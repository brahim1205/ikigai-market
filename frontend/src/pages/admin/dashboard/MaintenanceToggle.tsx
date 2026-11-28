interface MaintenanceToggleProps {
  enabled: boolean;
  saving: boolean;
  onToggle: () => void;
}

/** Interrupteur du mode maintenance (boutique fermée aux clients quand il est actif). */
export default function MaintenanceToggle({ enabled, saving, onToggle }: MaintenanceToggleProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white px-4 py-3 ring-1 ring-gray-900/5">
      <div>
        <p className="text-xs font-medium text-gray-500">Mode maintenance</p>
        <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-gray-900">
          <span className={`h-2 w-2 rounded-full ${enabled ? 'bg-amber-500' : 'bg-emerald-500'}`} aria-hidden="true" />
          {enabled ? 'Boutique fermée' : 'Boutique ouverte'}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        onClick={onToggle}
        disabled={saving}
        aria-checked={enabled}
        aria-label="Mode maintenance"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${enabled ? 'bg-amber-500' : 'bg-gray-300'}`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
