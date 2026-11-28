interface MaintenanceToggleProps {
  enabled: boolean;
  saving: boolean;
  onToggle: () => void;
}

export default function MaintenanceToggle({ enabled, saving, onToggle }: MaintenanceToggleProps) {
  return (
    <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 sm:items-center">
      <div className="rounded-lg bg-white/15 px-4 py-3">
        <div className="text-xs uppercase tracking-wide text-orange-100">Mode maintenance</div>
        <div className="mt-1 flex items-center gap-2 text-sm font-semibold">
          <span className={`h-2.5 w-2.5 rounded-full ${enabled ? 'bg-yellow-200' : 'bg-green-200'}`}></span>
          {enabled ? 'Actif' : 'Désactivé'}
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        disabled={saving}
        aria-pressed={enabled}
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
          enabled ? 'bg-white text-brand-hover hover:bg-orange-50' : 'bg-gray-900 text-white hover:bg-gray-800'
        }`}
      >
        <i className={saving ? 'ri-loader-4-line animate-spin' : 'ri-tools-line'}></i>
        {saving ? 'Sauvegarde...' : enabled ? 'Désactiver' : 'Activer'}
      </button>
    </div>
  );
}
