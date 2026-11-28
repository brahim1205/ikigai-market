import { type ProfileData } from '../settingsTypes';

interface ProfileSettingsTabProps {
  profile: ProfileData;
  saving: boolean;
  onChange: (field: keyof ProfileData, value: string) => void;
  onSave: () => void;
}

export default function ProfileSettingsTab({ profile, saving, onChange, onSave }: ProfileSettingsTabProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-brand rounded-full flex items-center justify-center">
          <i className="ri-user-line text-2xl text-white"></i>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Informations Personnelles</h3>
          <p className="text-gray-600">Gérez vos informations de profil administrateur</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Prénom</label>
          <input
            type="text"
            value={profile.firstName}
            onChange={(e) => onChange('firstName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Nom</label>
          <input
            type="text"
            value={profile.lastName}
            onChange={(e) => onChange('lastName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input
            type="email"
            value={profile.email}
            onChange={(e) => onChange('email', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            disabled
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Téléphone</label>
          <input
            type="tel"
            value={profile.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end pt-6 border-t border-gray-200">
        <button
          onClick={onSave}
          disabled={saving}
          className="px-8 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
        >
          {saving ? (
            <span className="flex items-center gap-2">
              <i className="ri-loader-4-line animate-spin"></i>
              Enregistrement...
            </span>
          ) : (
            <>
              <i className="ri-save-line mr-2"></i>
              Enregistrer les modifications
            </>
          )}
        </button>
      </div>
    </div>
  );
}
