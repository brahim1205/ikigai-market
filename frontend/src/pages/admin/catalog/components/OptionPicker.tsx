interface OptionPickerProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
}

/** Sélecteur multiple sous forme de pastilles (poids, tailles, couleurs). */
export default function OptionPicker({ label, options, selected, onChange }: OptionPickerProps) {
  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-gray-900">
        {label}
        {selected.length > 0 && <span className="ml-2 font-normal text-gray-500">{selected.length} choisi(s)</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={selected.includes(option)}
            onClick={() => toggle(option)}
            className={`h-8 rounded-full px-3 text-xs font-medium transition ${
              selected.includes(option) ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 ring-1 ring-inset ring-gray-900/15 hover:ring-gray-900/40'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
