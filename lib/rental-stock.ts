type CartLine = { id: string; kind: 'item' | 'package'; quantity: number };
type Component = { item_id: string; quantity: number };
type Bundle = { id: string; items: Component[] };
type OrderLine = Component & { kind: string; source_id: string; source_quantity?: number };

export function requirements(id: string, kind: string, packages: Bundle[]) {
  if (kind === 'item') return [{ item_id: id, quantity: 1 }];
  return packages.find(bundle => bundle.id === id)?.items ?? [];
}

export function availableUnits(components: Component[], stock: Record<string, number>) {
  if (!components.length) return 0;
  const needed = new Map<string, number>();
  for (const line of components) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) return 0;
    needed.set(line.item_id, (needed.get(line.item_id) ?? 0) + line.quantity);
  }
  return Math.min(...Array.from(needed, ([id, qty]) => Math.floor((stock[id] ?? 0) / qty)));
}

export function reorderLines(lines: OrderLine[], packages: Bundle[]): CartLine[] {
  const result = new Map<string, CartLine>();
  for (const line of lines) {
    if (line.kind === 'package') {
      if (result.has(line.source_id)) continue;
      const components = requirements(line.source_id, 'package', packages);
      const stored = lines.filter(l => l.kind === 'package' && l.source_id === line.source_id);
      const sums = (rows: Component[], id: string) => rows.filter(r => r.item_id === id).reduce((n,r) => n+r.quantity, 0);
      const ids = new Set([...components, ...stored].map(r => r.item_id));
      const ratios = Array.from(ids, id => sums(stored,id) / sums(components,id));
      const quantity = line.source_quantity ?? ratios[0];
      if (!components.length || !Number.isInteger(quantity) || quantity < 1 ||
          (!line.source_quantity && ratios.some(r => r !== quantity))) {
        throw new Error('This package has changed. Please choose it again from Packages.');
      }
      result.set(line.source_id, { id: line.source_id, kind: 'package', quantity });
    } else {
      const key = 'item:' + line.item_id;
      result.set(key, { id: line.item_id, kind: 'item', quantity: (result.get(key)?.quantity ?? 0) + line.quantity });
    }
  }
  return [...result.values()];
}
