import { useNavigate } from 'react-router-dom';

/**
 * Le changement de mot de passe passe par le flux de réinitialisation existant
 * (/reset-password). L'ancien formulaire n'était relié à aucun endpoint, et la 2FA
 * n'existe pas côté serveur.
 */
export default function SecurityTab() {
  const navigate = useNavigate();

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Sécurité</h2>

      <div className="p-4 bg-gray-50 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-gray-800">Mot de passe</h3>
          <p className="text-sm text-gray-500 mt-1">
            Pour changer votre mot de passe, recevez un code de réinitialisation.
          </p>
        </div>
        <button
          onClick={() => navigate('/reset-password')}
          className="px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap"
        >
          Changer le mot de passe
        </button>
      </div>
    </div>
  );
}
