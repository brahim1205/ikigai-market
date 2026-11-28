import type { ReactNode } from 'react';

interface RadioCardProps {
  name: string;
  value: string;
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}

/** Choix sous forme de carte, construit sur un vrai bouton radio (clavier et lecteurs d'écran). */
export default function RadioCard({ name, value, selected, onSelect, children }: RadioCardProps) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 rounded-2xl p-4 ring-inset transition ${
        selected ? 'bg-gray-50 ring-2 ring-gray-900' : 'ring-1 ring-gray-900/10 hover:ring-gray-900/30'
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        onChange={onSelect}
        className="h-5 w-5 shrink-0 accent-gray-900"
      />
      <div className="min-w-0 flex-1">{children}</div>
    </label>
  );
}
