import type { ReactNode } from 'react';

interface RadioCardProps {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}

/** Carte sélectionnable façon bouton radio (livraison, paiement). */
export default function RadioCard({ selected, onSelect, children }: RadioCardProps) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
        selected ? 'border-brand bg-brand-soft' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
            selected ? 'border-brand' : 'border-gray-300'
          }`}
        >
          {selected && <div className="w-3 h-3 bg-brand rounded-full"></div>}
        </div>
        {children}
      </div>
    </div>
  );
}
