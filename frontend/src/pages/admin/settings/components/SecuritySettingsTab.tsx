import { type PasswordData } from '../settingsTypes';

interface SecuritySettingsTabProps {
  passwordData: PasswordData;
  saving: boolean;
  onChange: (field: keyof PasswordData, value: string) => void;
  onSave: () => void;
}

export default function SecuritySettingsTab({ passwordData, saving, onChange, onSave }: SecuritySettingsTabProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center">
          <i className="ri-lock-line text-2xl text-white"></i>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Sécurité</h3>
          <p className="text-gray-600">Protégez votre compte administrateur</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Changer le mot de passe</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Mot de passe actuel</label>
              <input
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) => onChange('currentPassword', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Nouveau mot de passe</label>
              <input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) => onChange('newPassword', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Confirmer</label>
              <input
                type="password"
                value={passwordData.confirmPassword}
                onChange={(e) => onChange('confirmPassword', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button
              onClick={onSave}
              disabled={saving}
              className="px-6 py-2 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <i className="ri-loader-4-line animate-spin"></i>
                  Mise à jour...
                </span>
              ) : (
                <>
                  <i className="ri-lock-line mr-2"></i>
                  Mettre à jour le mot de passe
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <i className="ri-shield-check-line text-xl text-white"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">Authentification à deux facteurs</h4>
                <p className="text-sm text-gray-600">Ajoutez une couche de sécurité supplémentaire</p>
              </div>
            </div>
            <button className="px-6 py-2 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors cursor-pointer whitespace-nowrap text-sm font-medium">
              Activer
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <i className="ri-history-line text-xl text-white"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">Historique des connexions</h4>
                <p className="text-sm text-gray-600">Consultez vos dernières sessions</p>
              </div>
            </div>
            <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap text-sm font-medium">
              Voir l'historique
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
