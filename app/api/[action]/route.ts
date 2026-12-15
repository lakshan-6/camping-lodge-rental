import { NextResponse } from 'next/server';
import { revalidateTag, unstable_cache } from 'next/cache';
import { ZodError, z } from 'zod';
import nodemailer from 'nodemailer';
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
  'catalog', 'categories', 'packages', 'guides', 'orders',
  'profiles', 'messages', 'subscribers', 'roles',
] as const;
const textField = z.string().trim().min(1).max(500);
const phoneField = z.string().regex(/^[+\d ()-]{7,20}$/);
const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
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

async function checkoutCustomerDetailsReady(client: ReturnType<typeof db>) {
  const result = await client.from('orders').select('nic,email').limit(0);
  // The checkout database migration adds both columns and the new RPC signature atomically.
  if (result.error?.code === '42703') return false;
  checked(result);
  return true;
}

const readPublicCatalogue = unstable_cache(async () => {
  const client = db();
  const [site, entries, checkoutCustomerDetails] = await Promise.all([
    settings(),
    Promise.all(publicCatalogueTables.map(async table => {
      const query = client.from(table).select('*');
      const result = table === 'categories' ? await query : await query.eq('active', true);
      return [table, checked(result)] as const;
    })),
    checkoutCustomerDetailsReady(client).catch(() => null),
  ]);
  return { settings: site, ...Object.fromEntries(entries), demo: false, checkoutCustomerDetails };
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
  if (message.includes('Insufficient stock for selected dates')) return fail('Gear is unavailable for those dates. Change dates or reduce quantities.', 409);
  console.error('[API]', message);
  // Never send provider error internals or credentials to a public browser in production.
  return fail(process.env.NODE_ENV === 'production' ? 'Request failed. Please contact support.' : message, 500);
}

export async function GET(req: Request, { params }: Context) {
  try {
    const { action } = await params;
    if (action === 'availability') {
      if (!databaseConfigured()) return fail('Rental availability temporarily unavailable', 503);
      const url = new URL(req.url);
      const pickup = url.searchParams.get('pickup') ?? '';
      const end = url.searchParams.get('return') ?? '';
      const days = (Date.parse(end) - Date.parse(pickup)) / 86_400_000;
      if (![pickup,end].every(d => dateField.safeParse(d).success) || !Number.isInteger(days) || days < 1 || days > 90)
        return fail('Choose a rental period of 1 to 90 days');
      const rows = checked(await db().rpc('rental_availability', { p_pickup: pickup, p_return: end }));
      return ok(Object.fromEntries((rows ?? []).map((row: any) => [row.item_id, row.available])));
    }
    if (action === 'public') {
      if (!databaseConfigured()) {
        if (process.env.NODE_ENV === 'production') return fail('Rental catalogue temporarily unavailable', 503);
        return ok({ ...seed, demo: true });
      }
      return ok(await readPublicCatalogue());
    }

    if (action === 'reviews') {
      const s = await settings();
      if (!s.place_id || !process.env.GOOGLE_PLACES_API_KEY) return ok({ reviews: [] });
      const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(s.place_id)}`, {
        headers: {
          'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY,
          'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri',
        },
        next: { revalidate: 3600 },
      });
      if (!res.ok) return ok({ reviews: [] });
      const result = await res.json();
      const hidden: string[] = Array.isArray(s.hidden_reviews) ? s.hidden_reviews : [];
      return ok({ ...result, reviews: (result.reviews ?? []).filter((review: any) => !hidden.includes(review.name)) });
    }

    const user = await identity(req);
    if (!user) return fail('Sign in first', 401);
    const client = db();

    if (action === 'account') {
      // Verify the role separately; never misreport a profile-table error as Forbidden.
      const userRole = await role(user);
      const [profile, orders, favorites] = await Promise.all([
        client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        client.from('orders').select('id,number,user_id,name,phone,pickup,return_date,delivery,address,notes,lines,total,status,created_at,hold_until').eq('user_id', user.id).order('created_at', { ascending: false }),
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
    if (!databaseConfigured()) {
      return fail('Connect Supabase to enable submissions', 503);
    }
    const client = db();
    const user = await identity(req);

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

    const body = await req.json();
    if (body.website) return fail('Invalid submission');

    if (action === 'contact') {
      const values = z.object({
        name: textField,
        phone: phoneField.optional().or(z.literal('')),
        email: z.string().email(),
        subject: textField,
        message: z.string().min(1).max(5000),
      }).parse(body);
      checked(await client.from('messages').insert(values));
      let emailed = false;
      if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
        try {
          const port = Number(process.env.SMTP_PORT || 465);
          await nodemailer.createTransport({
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
        } catch (error) { console.error('[EMAIL] Contact notification failed:', error); }
      }
      return ok({ saved: true, emailed });
    }

    if (action === 'subscribe') {
      checked(await client.from('subscribers').insert(z.object({ name: textField, contact: textField }).parse(body)));
      return ok({ saved: true });
    }

    if (action === 'checkout') {
      const customerDetailsReady = await checkoutCustomerDetailsReady(client);
      if (customerDetailsReady !== (body.nic !== undefined)) {
        revalidateTag(publicCatalogueTag);
        return fail('Checkout details changed. Review the customer details and try again.', 409);
      }
      const customerDetails = customerDetailsReady ? z.object({
        nic: z.string({ required_error: 'Enter your NIC number.' }).trim().toUpperCase()
          .regex(/^(?:[0-9]{9}[VX]|[0-9]{12})$/, 'Enter a valid Sri Lankan NIC number.'),
        email: z.string().trim().pipe(z.string().max(254).email('Enter a valid email address.').or(z.literal(''))).optional(),
      }).parse(body) : null;
      const values = z.object({
        name: textField,
        phone: z.string().trim().max(20).refine(value => normalizeContactPhone(value) !== null, 'Enter a valid phone number.'),
        pickup: dateField, return_date: dateField,
        delivery: z.boolean(), address: z.string().max(1000), notes: z.string().max(2000),
        cart: z.array(z.object({
          id: z.string().uuid(), kind: z.enum(['item', 'package']), quantity: z.number().int().min(1).max(100),
        })).min(1).max(100),
      }).parse(body);
      const days = (Date.parse(values.return_date) - Date.parse(values.pickup)) / 86_400_000;
      const todaySriLanka = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date());
      if (!Number.isInteger(days) || days < 1 || days > 90 || values.pickup < todaySriLanka || (values.delivery && !values.address.trim())) {
        return fail('Invalid rental dates or delivery address');
      }
      const items = checked(await client.from('catalog').select('*').eq('active', true));
      const packages = checked(await client.from('packages').select('*').eq('active', true));
      const lines: any[] = [];
      const labels: string[] = [];
      let total = 0;
      for (const cartItem of values.cart) {
const product = (cartItem.kind === 'item' ? items ?? [] : packages ?? [])
  .find((entry: any) => entry.id === cartItem.id);
        if (!product) return fail('Item unavailable');
        const rate = Number(product.price);
        if (!Number.isFinite(rate) || rate < 0) return fail('Invalid item price');
        const lineTotal = rate * cartItem.quantity * days;
        total += lineTotal;
        labels.push(`${labels.length + 1}. ${product.name} x${cartItem.quantity} – Rs.${rate} x ${days} days = Rs.${lineTotal}`);
        const components = cartItem.kind === 'item' ? [{ item_id: product.id, quantity: 1 }] : product.items;
        if (!Array.isArray(components) || !components.length) return fail('Invalid package contents');
        for (const component of components) {
          const item = (items ?? []).find(
  (entry: any) => entry.id === component.item_id
);
          if (!item) return fail('Package item unavailable');
          const quantity = Number(component.quantity) * cartItem.quantity;
          if (!Number.isInteger(quantity) || quantity < 1) return fail('Invalid package quantity');
          lines.push({ item_id: component.item_id, quantity, name: item.name,
            source_quantity: cartItem.quantity, source: product.name, kind: cartItem.kind, source_id: product.id });
        }
      }
      const s = await settings();
      if (values.delivery) total += Number(s.delivery_charge || 0);
      if (s.deposit_enabled) total += Number(s.deposit || 0);
      const { cart: _cart, ...details } = values;
      // Database RPC performs date-overlap and stock checks atomically.
      const order = checked(await client.rpc('book', {
        p: { ...details, user_id: user?.id ?? null, lines, total },
        ...(customerDetails && { p_customer_details: { nic: customerDetails.nic, email: customerDetails.email || null } }),
      }));
      const message = [
        `Hello ${s.name}! I'd like to place a rental order.`,
        `Order: CL-${order.number}`, `Name: ${values.name}`, `Phone: ${values.phone}`,
        ...(customerDetails ? [`NIC: ${customerDetails.nic}`] : []),
        ...(customerDetails?.email ? [`Email: ${customerDetails.email}`] : []),
        `Pickup: ${values.pickup} | Return: ${values.return_date}`, 'Items:', ...labels,
        `Delivery: Rs.${values.delivery ? s.delivery_charge : 0}`,
        ...(s.deposit_enabled ? [`Non-refundable deposit: Rs.${s.deposit}`] : []),
        `TOTAL: Rs.${total}`, 'Please confirm availability. Thank you!',
      ].join('\n');
      return ok({ number: order.number, total, hold_until: order.hold_until,
        url: `https://wa.me/${String(s.whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(message)}` });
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
      const table = z.enum(['catalog', 'categories', 'packages', 'guides', 'orders', 'messages', 'roles']).parse(body.table);
      if (table === 'roles' && userRole !== 'Owner') return fail('Owner only', 403);
      if (table === 'orders') {
        checked(await client.rpc('change_status', {
          p_id: z.string().uuid().parse(body.id),
          p_status: z.enum(['Pending', 'Confirmed', 'Picked up', 'Returned', 'Cancelled']).parse(body.data?.status),
        }));
      } else if (table === 'roles') {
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
