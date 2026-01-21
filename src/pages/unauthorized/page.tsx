import { Link } from 'react-router-dom';
import logo from '../../assets/images/logo.png';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        {/* Logo Section */}
        <div className="mb-10">
          <Link to="/" className="inline-block">
            <img
              src={logo}
              alt="IKIGAÏ Market"
              className="h-24 w-auto mx-auto mb-4 hover:scale-105 transition-transform duration-300"
            />
          </Link>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Accès non autorisé</h1>
          <p className="text-gray-600">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
        </div>

        {/* Error Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-error-warning-line text-red-500 text-2xl"></i>
            </div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Rôle non reconnu</h2>
            <p className="text-gray-600 text-sm">
              Votre compte n'a pas été configuré avec un rôle valide. Veuillez contacter l'administrateur.
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Link
              to="/login"
              className="w-full bg-[#FE7C04] text-white py-3 rounded-lg font-semibold hover:bg-[#E56F03] transition-colors shadow-lg hover:shadow-xl block text-center"
            >
              Se reconnecter
            </Link>
            <Link
              to="/"
              className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors block text-center"
            >
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}