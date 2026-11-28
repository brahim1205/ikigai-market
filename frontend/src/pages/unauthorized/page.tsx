import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout';

export default function UnauthorizedPage() {
  return (
    <AuthLayout title="Accès refusé" subtitle="Votre compte n’a pas les droits nécessaires pour ouvrir cette page.">
      <div className="space-y-5">
        <div className="flex gap-3 rounded-2xl bg-gray-100 px-4 py-3 text-sm text-gray-700">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
          Si vous pensez qu’il s’agit d’une erreur, reconnectez-vous ou contactez la boutique.
        </div>
        <Link to="/login" className="flex h-12 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white hover:bg-gray-800">
          Se reconnecter
        </Link>
        <Link
          to="/"
          className="flex h-12 items-center justify-center rounded-full bg-white text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
        >
          Retour à la boutique
        </Link>
      </div>
    </AuthLayout>
  );
}
