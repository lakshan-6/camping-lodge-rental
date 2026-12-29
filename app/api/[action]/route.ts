import { NextResponse } from 'next/server';
import { revalidateTag, unstable_cache } from 'next/cache';
import { ZodError, z } from 'zod';
import nodemailer from 'nodemailer';
import { limitSender, readPublicForm } from '../../../lib/public-form-guard';
import { siteOrigin } from '../../../lib/seo';
import type { User } from '@supabase/supabase-js';
import { databaseConfigured, db, identity, settings } from '../../../lib/server';
import { normalizeContactPhone } from '../../../lib/contact-phone';
import { readTreks, saveTreks } from '../../../lib/trek-store';
import { trekSchema } from '../../../lib/trek-schema';
import seed from '../../../lib/seed.json';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ action: string }> };
type AdminRole = 'Owner' | 'Staff';

const adminTables = [
  'catalog', 'categories', 'packages', 'guides',
  'profiles', 'messages', 'subscribers', 'roles',
] as const;
const textField = z.string().trim().min(1).max(500);
const phoneField = z.string().regex(/^[+\d ()-]{7,20}$/);
const publicCatalogueTables = ['catalog', 'categories', 'packages', 'guides'] as const;
const publicCatalogueTag = 'public-catalogue';

function ok(data: unknown) { return NextResponse.json(data); }
function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
function checked<T extends { data: any; error: any }>(result: T): T['data'] {
  if (result.error) {
    const e = result.error;
    throw new Error(`Database error ${e.code ?? ''}: ${e.message}`.trim());
  }
  return result.data;
}

const readPublicCatalogue = unstable_cache(async () => {
  const client = db();
  const [site, entries] = await Promise.all([
    settings(),
    Promise.all(publicCatalogueTables.map(async table => {
      const query = client.from(table).select('*');
      const result = table === 'categories' ? await query : await query.eq('active', true);
      return [table, checked(result)] as const;
    })),
  ]);
  return { settings: site, ...Object.fromEntries(entries), demo: false };
}, [publicCatalogueTag], { revalidate: 60, tags: [publicCatalogueTag] });

// This function only reads roles. It never trusts a role sent from the browser.
async function role(user: User | null): Promise<AdminRole | null> {
  if (!user) return null;
  const { data, error } = await db()
    .from('roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) {
    console.error('[ADMIN] Role database lookup failed:', error.code, error.message);
    throw new Error(`Admin role lookup error (${error.code}): ${error.message}`);
  }
  if (!data || (data.role !== 'Owner' && data.role !== 'Staff')) {
    console.warn('[ADMIN] No Owner/Staff role for authenticated user');
    return null;
  }
  return data.role;
}

function responseError(error: unknown) {
  if (error instanceof ZodError) return fail('Invalid submission: ' + error.issues[0]?.message, 400);
  const message = error instanceof Error ? error.message : 'Unexpected request error';
  console.error('[API] Request failed', error instanceof Error ? error.name : 'Unknown error');
  // Never send provider error internals or credentials to a public browser in production.
  return fail(process.env.NODE_ENV === 'production' ? 'Request failed. Please contact support.' : message, 500);
}

export async function GET(req: Request, { params }: Context) {
  try {
    const { action } = await params;
    if (action === 'availability') return fail('Reload the site to request gear through WhatsApp.', 410);
    if (action === 'public') {
      if (!databaseConfigured()) {
        if (process.env.NODE_ENV === 'production') return fail('Rental catalogue temporarily unavailable', 503);
        return ok({ ...seed, demo: true });
      }
      return ok(await readPublicCatalogue());
    }

    // Older clients still call this path. Never fall back to billable Places Details.
    if (action === 'reviews') return ok({ reviews: [] });

    const user = await identity(req);
    if (!user) return fail('Sign in first', 401);
    const client = db();

    if (action === 'account') {
      // Verify the role separately; never misreport a profile-table error as Forbidden.
      const userRole = await role(user);
      const [profile, orders, favorites] = await Promise.all([
        client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        client.from('orders').select('id,number,lines,total,status').eq('user_id', user.id).order('created_at', { ascending: false }),
        client.from('favorites').select('item_id').eq('user_id', user.id),
      ]);
      let savedProfile = checked(profile);
      const savedOrders = checked(orders);
      const savedFavorites = checked(favorites);
      const signupPhone = normalizeContactPhone(user.user_metadata.contact_phone);
      if (!savedProfile && signupPhone) {
        // The email confirmation callback already has an authenticated user.
        // If another request creates the profile first, preserve that row.
        savedProfile = checked(await client.from('profiles')
          .upsert({ id: user.id, phone: signupPhone }, { onConflict: 'id', ignoreDuplicates: true })
          .select('*').maybeSingle());
        if (!savedProfile) {
          savedProfile = checked(await client.from('profiles').select('*').eq('id', user.id).maybeSingle());
        }
      }
      return ok({ profile: savedProfile, orders: savedOrders, favorites: savedFavorites, role: userRole });
    }

    if (action === 'treks') {
      if (!(await role(user))) return fail('Forbidden',403);
      return ok(await readTreks());
    }
    if (action === 'admin') {
      const userRole = await role(user);
      if (!userRole) return fail('Admin access requires an assigned Owner or Staff role', 403);
      const entries = await Promise.all(
        adminTables.filter(table => table !== 'roles' || userRole === 'Owner')
          .map(async table => [table, checked(await client.from(table).select('*'))] as const),
      );
      return ok({ role: userRole, settings: await settings(), ...Object.fromEntries(entries) });
    }
    return fail('Not found', 404);
  } catch (error) { return responseError(error); }
}

export async function POST(req: Request, { params }: Context) {
  try {
    const { action } = await params;
    // Reject stale checkout clients before reading any customer details.
    if (action === 'checkout') return fail('Reload your cart to request gear through WhatsApp.', 410);
    if (!databaseConfigured()) {
      return fail('Connect Supabase to enable submissions', 503);
    }
    const form = action === 'contact' || action === 'subscribe' ? await readPublicForm(req, action, siteOrigin) : null;
    if (form instanceof Response) return form;
    const client = db();
    const user = form ? null : await identity(req);

    if (action === 'upload') {
      if (!(await role(user))) return fail('Forbidden', 403);
      const file = (await req.formData()).get('file');
      if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
        return fail('Choose JPEG, PNG or WebP under 5 MB');
      }
      const path = `${crypto.randomUUID()}.${file.type.split('/')[1]}`;
      checked(await client.storage.from('gear').upload(path, file, { contentType: file.type }));
      return ok({ url: client.storage.from('gear').getPublicUrl(path).data.publicUrl });
    }

    const body = form ?? await req.json();
    if (body.website) return fail('Invalid submission');

    if (action === 'contact') {
      const values = z.object({
        name: textField,
        phone: phoneField.optional().or(z.literal('')),
        email: z.string().trim().max(254).email(),
        subject: textField.regex(/^[^\r\n]+$/),
        message: z.string().trim().min(1).max(5000),
      }).parse(body);
      const blocked = limitSender(action, values.email);
      if (blocked) return blocked;
      checked(await client.from('messages').insert(values));
      let emailed = false;
      if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
        try {
          const port = Number(process.env.SMTP_PORT || 465);
          await nodemailer.createTransport({
            disableFileAccess: true,
            disableUrlAccess: true,
            host: process.env.SMTP_HOST || 'smtp.gmail.com', port,
            secure: port === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
          }).sendMail({
            from: process.env.SMTP_USER,
            to: (await settings()).email,
            replyTo: values.email,
            subject: `Camping Lodge: ${values.subject}`,
            text: JSON.stringify(values, null, 2),
          });
          emailed = true;
        } catch { console.error('[EMAIL] Contact notification failed'); }
      }
      return ok({ saved: true, emailed });
    }

    if (action === 'subscribe') {
      const values = z.object({ name: textField, contact: textField }).parse(body);
      const contact = normalizeContactPhone(values.contact) ?? z.string().max(254).email().parse(values.contact);
      const blocked = limitSender(action, contact);
      if (blocked) return blocked;
      checked(await client.from('subscribers').insert({ ...values, contact }));
      return ok({ saved: true });
    }

    if (!user) return fail('Sign in first', 401);
    if (action === 'profile') {
      const values = z.object({ name: textField, phone: phoneField, address: z.string().max(1000) }).parse(body);
      checked(await client.from('profiles').upsert({ ...values, id: user.id }));
      return ok({ saved: true });
    }
    if (action === 'favorite') {
      const itemId = z.string().uuid().parse(body.id);
      if (body.remove) checked(await client.from('favorites').delete().eq('user_id', user.id).eq('item_id', itemId));
      else checked(await client.from('favorites').upsert({ user_id: user.id, item_id: itemId }));
      return ok({ saved: true });
    }

    const userRole = await role(user);
    if (!userRole) return fail('Forbidden', 403);
    if (action === 'treks') {
      const {revision, data} = z.object({revision:z.number().int().nonnegative(), data:trekSchema}).parse(body);
      const saved = await saveTreks(revision,data);
      return saved ? ok(saved) : fail('Another admin saved changes. Reload the packages before editing again.',409);
    }
    if (action === 'settings') {
      if (userRole !== 'Owner') return fail('Owner only', 403);
      checked(await client.from('settings').upsert({ id: 1, data: body }));
      revalidateTag(publicCatalogueTag);
      return ok({ saved: true });
    }
    if (action === 'manage') {
      const table = z.enum(['catalog', 'categories', 'packages', 'guides', 'messages', 'roles']).parse(body.table);
      if (table === 'roles' && userRole !== 'Owner') return fail('Owner only', 403);
      if (table === 'roles') {
        if (body.remove) {
          const id = z.string().uuid().parse(body.id);
          // Prevent deleting your own last Owner role accidentally.
          if (id === user.id) return fail('You cannot remove your own Owner access', 400);
          checked(await client.from('roles').delete().eq('user_id', id));
        } else {
          const values = z.object({ user_id: z.string().uuid(), role: z.enum(['Owner', 'Staff']) }).parse(body.data);
          if (values.user_id === user.id && values.role !== 'Owner') return fail('You cannot demote your own Owner account');
          checked(await client.from('roles').upsert(values));
        }
      } else if (body.remove) {
        checked(await client.from(table).delete().eq('id', z.string().uuid().parse(body.id)));
      } else {
        checked(await client.from(table).upsert({ ...body.data, ...(body.id ? { id: z.string().uuid().parse(body.id) } : {}) }));
      }
      if (publicCatalogueTables.some(publicTable => publicTable === table)) revalidateTag(publicCatalogueTag);
      return ok({ saved: true });
    }
    return fail('Not found', 404);
  } catch (error) { return responseError(error); }
}
