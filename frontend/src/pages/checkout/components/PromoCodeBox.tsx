import { X } from 'lucide-react';
import { formatPrice } from '../../../lib/product';

export interface AppliedPromo {
  code: string;
  discount_amount: number;
  final_amount: number;
}

interface PromoCodeBoxProps {
  value: string;
  error: string;
  applied: AppliedPromo | null;
  onChange: (value: string) => void;
  onApply: () => void;
  onRemove: () => void;
}

export default function PromoCodeBox({ value, error, applied, onChange, onApply, onRemove }: PromoCodeBoxProps) {
  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-sm">
        <span className="text-emerald-800">
          Code <span className="font-bold">{applied.code}</span> : −{formatPrice(applied.discount_amount)}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Retirer le code promo"
          className="grid h-7 w-7 place-items-center rounded-full text-emerald-800 hover:bg-emerald-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="promo-code" className="text-sm font-medium text-gray-700">
        Code promo
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="promo-code"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onApply();
            }
          }}
          placeholder="EX. BIENVENUE"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'promo-error' : undefined}
          className="h-11 min-w-0 flex-1 rounded-full border-0 bg-gray-100 px-4 text-sm uppercase placeholder:normal-case placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        <button
          type="button"
          onClick={onApply}
          disabled={!value.trim()}
          className="h-11 rounded-full bg-white px-4 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40 disabled:opacity-40"
        >
          Appliquer
        </button>
      </div>
      {error && (
        <p id="promo-error" role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
