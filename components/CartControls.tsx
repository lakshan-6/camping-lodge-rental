'use client';
import { useState } from 'react';
export function CartQuantityInput({
  quantity,
  onQuantityChange,
}: {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      aria-label="Quantity"
      type="number"
      inputMode="numeric"
      min="1"
      max="100"
      step="1"
      value={draft ?? quantity}
      onChange={(event) => {
        const input = event.currentTarget;
        setDraft(input.value);
        const next = input.valueAsNumber;
        if (Number.isInteger(next) && next >= 1 && next <= 100 && next !== quantity) {
          onQuantityChange(next);
        }
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export function CartIcon({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <path d="M3 3h2l3 12h11l3-9H6M9 21h.01M18 21h.01" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
