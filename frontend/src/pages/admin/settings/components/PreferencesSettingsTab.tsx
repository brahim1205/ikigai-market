import { type AdminPreferences } from '../settingsTypes';

const NOTIFICATION_OPTIONS: Array<{ key: keyof AdminPreferences['notifications']; label: string; icon: string }> = [
  { key: 'email', label: 'Email', icon: 'ri-mail-line' },
  { key: 'push', label: 'Notifications push', icon: 'ri-notification-line' },
  { key: 'sms', label: 'SMS', icon: 'ri-phone-line' },
  { key: 'orders', label: 'Nouvelles commandes', icon: 'ri-shopping-bag-line' },
  { key: 'marketing', label: 'Campagnes marketing', icon: 'ri-megaphone-line' },
];

interface PreferencesSettingsTabProps {
  preferences: AdminPreferences;
  onChange: <K extends keyof AdminPreferences>(field: K, value: AdminPreferences[K]) => void;
  onNotificationChange: (type: keyof AdminPreferences['notifications'], value: boolean) => void;
  onSave: () => void;
}

export default function PreferencesSettingsTab({ preferences, onChange, onNotificationChange, onSave }: PreferencesSettingsTabProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center">
          <i className="ri-settings-2-line text-2xl text-white"></i>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Préférences</h3>
          <p className="text-gray-600">Personnalisez votre expérience d'administration</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Langue</label>
            <select
              value={preferences.language}
              onChange={(e) => onChange('language', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Thème</label>
            <select
              value={preferences.theme}
              onChange={(e) => onChange('theme', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            >
              <option value="light">Clair</option>
              <option value="dark">Sombre</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Vue par défaut</label>
            <select
              value={preferences.dashboard.defaultView}
              onChange={(e) => onChange('dashboard', { ...preferences.dashboard, defaultView: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            >
              <option value="analytics">Analyses</option>
              <option value="orders">Commandes</option>
              <option value="products">Produits</option>
            </select>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-800">Notifications</h4>
            {NOTIFICATION_OPTIONS.map((notif) => (
              <div key={notif.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <i className={`${notif.icon} text-gray-600`}></i>
                  <span className="text-sm font-medium text-gray-700">{notif.label}</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.notifications[notif.key]}
                    aria-label={notif.label}
                    onChange={(e) => onNotificationChange(notif.key, e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-6 border-t border-gray-200">
        <button
          onClick={onSave}
          className="px-8 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap"
        >
          <i className="ri-save-line mr-2"></i>
          Sauvegarder les préférences
        </button>
      </div>
    </div>
  );
}
