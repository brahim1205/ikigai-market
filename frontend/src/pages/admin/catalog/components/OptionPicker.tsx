interface OptionPickerProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  activeClass: string;
  hoverClass: string;
  countLabel: string;
}

/** Sélecteur multiple sous forme de pastilles (couleurs, tailles, poids). */
export default function OptionPicker({
  label,
  options,
  selected,
  onChange,
  activeClass,
  hoverClass,
  countLabel,
}: OptionPickerProps) {
  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={selected.includes(option)}
            onClick={() => toggle(option)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer ${
              selected.includes(option) ? activeClass : `bg-white text-gray-600 border-gray-300 ${hoverClass}`
            }`}
          >
            {option}
          </button>
        ))}
      </div>
      {selected.length > 0 && (
        <p className="text-xs text-gray-500 mt-1">
          {selected.length} {countLabel}
        </p>
      )}
    </div>
  );
}
