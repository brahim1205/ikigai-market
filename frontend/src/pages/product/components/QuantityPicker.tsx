import { Minus, Plus } from 'lucide-react';

interface QuantityPickerProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  size?: 'md' | 'sm';
}

/** Sélecteur de quantité − / + (fiche produit et panier). */
export default function QuantityPicker({ value, max, onChange, size = 'md' }: QuantityPickerProps) {
  const set = (next: number) => {
    if (next >= 1 && next <= max) onChange(next);
  };
  const h = size === 'md' ? 'h-12' : 'h-9';
  const btn = `grid ${size === 'md' ? 'w-12' : 'w-9'} place-items-center text-gray-700 transition hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-30`;

  return (
    <div className={`inline-flex ${h} items-center rounded-full bg-white ring-1 ring-gray-900/15`}>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= 1} aria-label="Diminuer la quantité" className={`${btn} h-full`}>
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <output aria-live="polite" aria-label="Quantité" className="min-w-[2rem] text-center text-sm font-semibold tabular-nums">
        {value}
      </output>
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} aria-label="Augmenter la quantité" className={`${btn} h-full`}>
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
