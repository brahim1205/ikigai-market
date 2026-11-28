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
  return (
    <div className="border-t border-gray-200 pt-4 mb-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 bg-brand-soft rounded-full flex items-center justify-center">
          <i className="ri-coupon-line text-sm text-brand"></i>
        </div>
        <label htmlFor="promo-code" className="text-sm font-medium text-gray-700">Code promo</label>
      </div>

      {!applied ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              id="promo-code"
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              placeholder="Saisir votre code promo"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            />
            <button
              onClick={onApply}
              className="px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors text-sm font-medium cursor-pointer"
            >
              Appliquer
            </button>
          </div>
          {error && <p className="text-red-500 text-xs">{error}</p>}
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <i className="ri-check-line text-green-600"></i>
              <span className="text-sm font-medium text-green-800">Code {applied.code} appliqué</span>
            </div>
            <button
              onClick={onRemove}
              aria-label="Retirer le code promo"
              className="text-red-500 hover:text-red-700 text-sm cursor-pointer"
            >
              <i className="ri-close-line"></i>
            </button>
          </div>
          <p className="text-xs text-green-600 mt-1">Économie de {applied.discount_amount.toFixed(0)} FCFA</p>
        </div>
      )}
    </div>
  );
}
