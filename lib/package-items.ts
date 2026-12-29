export type PackageLine = { item_id: string; quantity: number };
export function parsePackageItems(value: unknown): PackageLine[] | null {
  try {
    const items = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(items) &&
      items.every(
        (line) =>
          line &&
          typeof line.item_id === 'string' &&
          Number.isInteger(line.quantity) &&
          line.quantity > 0,
      )
      ? items
      : null;
  } catch {
    return null;
  }
}
