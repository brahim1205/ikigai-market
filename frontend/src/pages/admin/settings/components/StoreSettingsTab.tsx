import { type StoreSettings } from '../settingsTypes';

interface StoreSettingsTabProps {
  settings: StoreSettings;
  onChange: <K extends keyof StoreSettings>(field: K, value: StoreSettings[K]) => void;
  onSave: () => void;
}

export default function StoreSettingsTab({ settings, onChange, onSave }: StoreSettingsTabProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
          <i className="ri-store-3-line text-2xl text-white"></i>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Paramètres de la Boutique</h3>
          <p className="text-gray-600">Configurez les informations générales de votre boutique</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Nom de la boutique</label>
          <input
            type="text"
            value={settings.storeName}
            onChange={(e) => onChange('storeName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Email de contact</label>
          <input
            type="email"
            value={settings.storeEmail}
            onChange={(e) => onChange('storeEmail', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Téléphone</label>
          <input
            type="tel"
            value={settings.storePhone}
            onChange={(e) => onChange('storePhone', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Devise</label>
          <select
            value={settings.currency}
            onChange={(e) => onChange('currency', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          >
            <option value="FCFA">FCFA (Franc CFA)</option>
            <option value="EUR">EUR (Euro)</option>
            <option value="USD">USD (Dollar)</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Fuseau horaire</label>
          <select
            value={settings.timezone}
            onChange={(e) => onChange('timezone', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          >
            <option value="Africa/Dakar">Africa/Dakar (GMT+0)</option>
            <option value="Europe/Paris">Europe/Paris (GMT+1)</option>
            <option value="America/New_York">America/New_York (GMT-5)</option>
          </select>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="ri-tools-line text-xl text-yellow-600"></i>
            <div>
              <p className="text-sm font-medium text-yellow-800">Mode maintenance</p>
              <p className="text-xs text-yellow-700">Affiche temporairement un message aux visiteurs du site public</p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.maintenance}
              onChange={(e) => onChange('maintenance', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500"></div>
          </label>
        </div>
        <div className="mt-4 space-y-2">
          <label className="block text-sm font-medium text-yellow-800">Message affiché aux visiteurs</label>
          <textarea
            value={settings.maintenanceMessage}
            onChange={(e) => onChange('maintenanceMessage', e.target.value)}
            rows={3}
            className="w-full px-4 py-3 border border-yellow-200 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent text-sm text-gray-800"
            placeholder="Le site est actuellement en mode maintenance. Nous revenons très bientôt."
          />
        </div>
      </div>

      <div className="flex justify-end pt-6 border-t border-gray-200">
        <button
          onClick={onSave}
          className="px-8 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap"
        >
          <i className="ri-save-line mr-2"></i>
          Sauvegarder les paramètres
        </button>
      </div>
    </div>
  );
}
