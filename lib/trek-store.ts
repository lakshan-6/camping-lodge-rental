import { cache } from 'react';
import { databaseConfigured, db } from './server';
import { treks, trekInfo } from './treks';
import { trekSchema, type TrekData, type TrekRecord } from './trek-schema';

const initial: TrekData = {
  trips: treks.map((trip, artwork) => ({
    ...trip, artwork, images: [], active: true, price: null, priceUnit: 'per person',
  })),
  info: trekInfo,
};

export const readTreks = cache(async (): Promise<TrekRecord> => {
  if (!databaseConfigured() && process.env.NODE_ENV !== 'production') return {revision:0, data:initial};
  const result = await db().from('trek_catalogue').select('revision,data').eq('id',1).maybeSingle();
  if (result.error) throw new Error('Trekking catalogue unavailable. Check the database migration.');
  if (!result.data) return {revision:0, data:initial};
  return {revision:result.data.revision, data:trekSchema.parse(result.data.data)};
});

export async function publicTreks() {
  const {data} = await readTreks();
  return {info:data.info, trips:data.trips.filter(t=>t.active)};
}

// One atomic write keeps the order, visibility and common terms in sync.
export async function saveTreks(revision:number, data:TrekData) {
  const table = db().from('trek_catalogue');
  const row = {revision: revision+1, data};
  const query = revision === 0 ? table.insert({id:1,...row}) :
    table.update(row).eq('id',1).eq('revision',revision);
  const result = await query.select('revision').maybeSingle();
  if (result.error?.code === '23505') return null;
  if (result.error) throw new Error('Could not save trekking packages.');
  return result.data ? row : null;
}
