interface VariantChipsProps {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
  activeClass: string;
  hoverClass: string;
}

export default function VariantChips({ label, options, selected, onSelect, activeClass, hoverClass }: VariantChipsProps) {
  if (options.length === 0) return null;

  return (
    <div className="mb-4">
      <span className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">{label}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected === option}
            onClick={() => onSelect(option)}
            className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-all cursor-pointer ${
              selected === option ? activeClass : `bg-white text-gray-700 border-gray-300 ${hoverClass}`
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
