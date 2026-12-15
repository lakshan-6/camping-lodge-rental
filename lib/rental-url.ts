export function rentalPath(item: { id: string; name: string }, section: 'rent' | 'packages' = 'rent') {
  const slug = item.name.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `/${section}/${slug || 'gear'}--${item.id}`;
}

export function rentalId(segment: string) {
  return /--([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})$/i.exec(segment)?.[1];
}
