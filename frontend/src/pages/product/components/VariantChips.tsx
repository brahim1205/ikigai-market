interface VariantChipsProps {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}

export default function VariantChips({ label, options, selected, onSelect }: VariantChipsProps) {
  if (options.length === 0) return null;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-gray-900">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={selected === option}
            onClick={() => onSelect(selected === option ? '' : option)}
            className={`h-10 rounded-full px-4 text-sm font-medium transition ${
              selected === option
                ? 'bg-gray-900 text-white'
                : 'bg-white text-gray-700 ring-1 ring-gray-900/15 hover:ring-gray-900/40'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
