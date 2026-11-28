interface QuantityPickerProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
}

export default function QuantityPicker({ value, max, onChange }: QuantityPickerProps) {
  const set = (next: number) => {
    if (next >= 1 && next <= max) onChange(next);
  };

  return (
    <div className="mb-4 sm:mb-6">
      <span className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Quantité</span>
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex items-center border border-gray-300 rounded-lg">
          <button
            onClick={() => set(value - 1)}
            disabled={value <= 1}
            aria-label="Diminuer la quantité"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <i className="ri-subtract-line text-lg sm:text-xl"></i>
          </button>
          <input
            type="text"
            value={value}
            readOnly
            aria-label="Quantité"
            className="w-12 sm:w-16 h-9 sm:h-10 text-center border-x border-gray-300 font-semibold text-sm sm:text-base"
          />
          <button
            onClick={() => set(value + 1)}
            disabled={value >= max}
            aria-label="Augmenter la quantité"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <i className="ri-add-line text-lg sm:text-xl"></i>
          </button>
        </div>
        <span className="text-xs sm:text-sm text-gray-600">Max: {max}</span>
      </div>
    </div>
  );
}
