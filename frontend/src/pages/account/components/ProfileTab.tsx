export interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

const FIELDS: Array<{ key: keyof ProfileData; label: string; type?: string; wide?: boolean; disabled?: boolean }> = [
  { key: 'firstName', label: 'Prénom' },
  { key: 'lastName', label: 'Nom' },
  { key: 'email', label: 'Email', type: 'email', disabled: true },
  { key: 'phone', label: 'Téléphone', type: 'tel' },
  { key: 'address', label: 'Adresse', wide: true },
  { key: 'city', label: 'Ville' },
  { key: 'postalCode', label: 'Code Postal' },
];

interface ProfileTabProps {
  profile: ProfileData;
  saving: boolean;
  onChange: (field: keyof ProfileData, value: string) => void;
  onSave: () => void;
}

export default function ProfileTab({ profile, saving, onChange, onSave }: ProfileTabProps) {
  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Informations Personnelles</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FIELDS.map((field) => (
          <div key={field.key} className={field.wide ? 'md:col-span-2' : undefined}>
            <label htmlFor={`profile-${field.key}`} className="block text-sm font-medium text-gray-700 mb-2">
              {field.label}
            </label>
            <input
              id={`profile-${field.key}`}
              type={field.type ?? 'text'}
              value={profile[field.key]}
              onChange={(e) => onChange(field.key, e.target.value)}
              disabled={field.disabled}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
            />
          </div>
        ))}
      </div>

      <button
        onClick={onSave}
        disabled={saving}
        className="mt-6 px-8 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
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
  );
}
