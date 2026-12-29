'use client';
import { money } from '../lib/money';
import { parsePackageItems, type PackageLine } from '../lib/package-items';
type InventoryEntry = { id: string; name: string; active: boolean };
type PricedInventoryEntry = InventoryEntry & { price: number | string };

function PackageInventoryWarnings({
  items,
  catalog,
  onChange,
}: {
  items: PackageLine[] | string;
  catalog: InventoryEntry[];
  onChange: (items: PackageLine[]) => void;
}) {
  if (!Array.isArray(items)) return null;
  const unavailable = items.filter(
    (line) => !catalog.some((item) => item.id === line.item_id && item.active),
  );
  if (!unavailable.length) return null;

  return (
    <div className="notice">
      <p>This package cannot be booked while it contains missing or inactive gear.</p>
      {unavailable.map((line, index) => {
        const entry = catalog.find((item) => item.id === line.item_id);
        return (
          <div className="row" key={line.item_id + ':' + index}>
            <span>
              {line.quantity} ×{' '}
              {entry ? entry.name + ' (inactive)' : 'Missing gear (' + line.item_id + ')'}
            </span>
            <button type="button" onClick={() => onChange(items.filter((item) => item !== line))}>
              Remove from package
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function PackagePricingFields({
  items,
  catalog,
  price,
  onItemsChange,
  onPriceChange,
}: {
  items: unknown;
  catalog: PricedInventoryEntry[];
  price: number | string;
  onItemsChange: (items: PackageLine[]) => void;
  onPriceChange: (price: string) => void;
}) {
  const lines = parsePackageItems(items);
  const quantities = new Map<string, number>();
  for (const line of lines ?? []) {
    quantities.set(line.item_id, (quantities.get(line.item_id) ?? 0) + line.quantity);
  }
  const total = catalog.reduce(
    (sum, item) => sum + Number(item.price) * (quantities.get(item.id) ?? 0),
    0,
  );
  const hasMissingGear = lines?.some((line) => !catalog.some((item) => item.id === line.item_id));

  return (
    <fieldset className="fields min-w-0">
      <legend className="font-bold">Package items and pricing</legend>
      {!lines && <p role="alert">Enter a valid items list to calculate the daily total.</p>}
      <PackageInventoryWarnings items={lines ?? []} catalog={catalog} onChange={onItemsChange} />
      <p className="row space">
        <strong>
          {hasMissingGear ? 'Daily total for listed gear' : 'Daily total if rented separately'}
        </strong>
        <output className="price" aria-live="polite">
          {lines ? `${money(total)} / day` : '—'}
        </output>
      </p>
      <label>
        Package rental price (Rs. per day)
        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={price ?? ''}
          onChange={(event) => onPriceChange(event.target.value)}
        />
      </label>
      <div className="stack max-h-80 overflow-y-auto">
        {catalog.map((item) => {
          const quantity = quantities.get(item.id) ?? 0;
          return (
            <div className="row space" key={item.id}>
              <div className="min-w-0">
                <p>
                  {item.name}
                  {!item.active && ' (inactive)'}
                </p>
                <p className="muted">
                  {quantity
                    ? `${quantity} × ${money(item.price)} = ${money(Number(item.price) * quantity)} / day`
                    : `${money(item.price)} / day`}
                </p>
              </div>
              <input
                aria-label={item.name + ' quantity'}
                className="max-w-24"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={quantity || ''}
                disabled={!lines}
                onChange={(event) => {
                  if (!lines) return;
                  const nextQuantity = Math.max(0, Math.trunc(Number(event.target.value) || 0));
                  const next = lines.filter((line) => line.item_id !== item.id);
                  if (nextQuantity) next.push({ item_id: item.id, quantity: nextQuantity });
                  onItemsChange(next);
                }}
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
