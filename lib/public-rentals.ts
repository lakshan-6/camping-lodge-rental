import { cache } from 'react';
import seed from './seed.json';
import { databaseConfigured, db } from './server';

const columns = 'id,name,category,description,price,images,specs,featured,created_at';
const preview = () => !databaseConfigured() && process.env.NODE_ENV !== 'production';

export async function catalogueCategories(): Promise<{name: string}[] | undefined> {
  if (preview()) return undefined;
  const { data, error } = await db().from('categories').select('name');
  if (error || !data) return undefined;
  return data;
}

export const activeCatalogue = cache(async () => {
  if (preview()) return seed.catalog.filter(item => item.active);
  const items = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const { data, error } = await db().from('catalog').select(columns)
      .eq('active', true).order('id').range(start, start + size - 1);
    if (error) throw error;
    items.push(...data);
    if (data.length < size) return items;
  }
});

export const activeItem = cache(async (id: string) => {
  if (preview()) return seed.catalog.find(item => item.active && item.id === id);
  const { data, error } = await db().from('catalog').select(columns)
    .eq('active', true).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
});

export const activePackages = cache(async () => {
  if (preview()) return seed.packages.filter(bundle => bundle.active);
  const { data, error } = await db().from('packages')
    .select('id,name,description,price,items,image,featured').eq('active', true);
  if (error) throw error;
  return data;
});

export async function activeGuides() {
  if (!databaseConfigured()) return undefined;
  const {data, error} = await db().from('guides')
    .select('id,title,category,content,image').eq('active', true);
  return error ? undefined : data ?? [];
}
