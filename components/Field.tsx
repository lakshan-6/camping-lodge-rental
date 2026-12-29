'use client';
import { useId } from 'react';
// options lists suggestions shown as the admin types; any other value can still be entered.
export function Field({
  name,
  value,
  onChange,
  type = 'text',
  required = false,
  options,
}: {
  name: string;
  value: any;
  onChange: (v: any) => void;
  type?: string;
  required?: boolean;
  options?: string[];
}) {
  const listId = useId();
  const suggest = !!options?.length && type !== 'textarea';
  return (
    <label>
      {name}
      {type === 'textarea' ? (
        <textarea value={value ?? ''} required={required} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          type={type}
          required={required}
          list={suggest ? listId : undefined}
          checked={type === 'checkbox' ? !!value : undefined}
          value={type === 'checkbox' ? undefined : (value ?? '')}
          onChange={(e) =>
            onChange(
              type === 'checkbox'
                ? e.target.checked
                : type === 'number'
                  ? Number(e.target.value)
                  : e.target.value,
            )
          }
        />
      )}
      {suggest && (
        <datalist id={listId}>
          {options!.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </label>
  );
}
