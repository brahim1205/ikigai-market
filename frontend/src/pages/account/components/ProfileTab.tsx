import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';

export interface ProfileData {
  fullName: string;
  email: string;
  phone: string;
}

/**
 * Informations du compte, en lecture seule : l'API ne permet pas encore de les modifier
 * (l'ancien formulaire affichait « en cours de développement » à l'enregistrement).
 */
export default function ProfileTab({ profile }: { profile: ProfileData }) {
  const rows = [
    { label: 'Nom', value: profile.fullName || '—' },
    { label: 'Téléphone', value: profile.phone || '—' },
    { label: 'Email', value: profile.email || 'Non renseigné' },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="profile-title" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5">
        <h2 id="profile-title" className="text-lg font-bold">
          Mes informations
        </h2>
        <dl className="mt-5 divide-y divide-gray-100">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-gray-500">{row.label}</dt>
              <dd className="text-right font-medium text-gray-900">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex items-start gap-2 text-sm text-gray-500">
          <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Pour modifier ces informations, contactez-nous au{' '}
            <a href="tel:+221787152818" className="font-medium text-gray-900 hover:underline">
              78 715 28 18
            </a>
            .
          </span>
        </p>
      </section>

      <section aria-labelledby="security-title" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5">
        <h2 id="security-title" className="text-lg font-bold">
          Mot de passe
        </h2>
        <p className="mt-2 text-sm text-gray-500">Recevez un code de vérification pour choisir un nouveau mot de passe.</p>
        <Link
          to="/reset-password"
          className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
        >
          Changer le mot de passe
        </Link>
      </section>
    </div>
  );
}
