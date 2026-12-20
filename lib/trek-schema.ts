import { z } from 'zod';

const text = z.string().trim().min(1, 'Complete the required fields.').max(500);
const points = z.array(text).max(50);
const amount = z.number().positive().finite();
const uploadedPhoto = z.string().url().max(2048).refine(url =>
  url.startsWith('https://') && new URL(url).origin === process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '') &&
  /^\/storage\/v1\/object\/public\/gear\/[\w-]+\.(?:png|webp|jpe?g)$/i.test(new URL(url).pathname),
  'Use a photo uploaded to Camping Lodge.');
const photo = z.union([z.string().regex(/^\/treks\/[a-z0-9-]+\.webp$/), uploadedPhoto]);

export const tripSchema = z.object({
  id: text.max(24), slug: z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a unique lowercase URL with hyphens.'),
  title: text, location: text, duration: text, difficulty: text, type: text,
  distance: text.nullable(), walking: text.optional(), fromKandy: text.optional(),
  price: amount.nullable(),
  // Saved catalogues from before the three-guest tier have no trio field.
  usdRates: z.object({solo:amount, pair:amount, trio:amount.default(48), group:amount, porter:amount}).optional(),
  priceUnit: z.enum(['per person','per group','per package']),
  summary: text, about: z.string().trim().min(1).max(10000),
  highlights: points, included: points, packing: points, conditions: points, notes: points,
  images: z.array(photo).max(12), active: z.boolean(), artwork: z.number().int().min(0).max(3),
}).refine(t => !t.usdRates || t.price === null, 'Choose either USD group rates or an LKR price.');
export const trekSchema = z.object({
  brochureVersion: z.union([z.literal(1), z.literal(2)]).optional(),
  trips: z.array(tripSchema).max(100),
  info: z.array(z.object({title:text, text:z.string().trim().min(1).max(5000)})).min(1).max(20),
}).refine(({trips}) => ['slug','id'].every(k =>
  new Set(trips.map(t=>t[k as 'id'|'slug'].toLowerCase())).size === trips.length),
  'Each package must have a unique number and URL.');
export type Trek = z.infer<typeof tripSchema>;
export type TrekData = z.infer<typeof trekSchema>;
export type TrekRecord = { revision:number; data:TrekData };
