import { useNavigate } from 'react-router-dom';

export default function QuickActions() {
  const navigate = useNavigate();
  return (
    <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
          <i className="ri-flashlight-line text-xl text-purple-600"></i>
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">Actions rapides</h3>
          <p className="text-sm text-gray-600">Accès rapide aux fonctionnalités</p>
        </div>
      </div>
      <div className="space-y-3">
        <button
          onClick={() => navigate('/admin/catalog')}
          className="w-full flex items-center gap-4 rounded-xl bg-gray-900 p-4 text-white transition hover:bg-gray-800"
        >
          <i className="ri-add-line text-xl"></i>
          <span className="text-sm font-medium">Ajouter un produit</span>
        </button>

        <button
          onClick={() => navigate('/admin/categories')}
          className="w-full flex items-center gap-4 p-4 rounded-xl text-gray-700 ring-1 ring-gray-900/10 transition hover:ring-gray-900/30 hover:text-gray-900"
        >
          <i className="ri-folder-line text-xl"></i>
          <span className="text-sm font-medium">Gérer les catégories</span>
        </button>

        <button
          onClick={() => navigate('/admin/analytics')}
          className="w-full flex items-center gap-4 p-4 rounded-xl text-gray-700 ring-1 ring-gray-900/10 transition hover:ring-gray-900/30 hover:text-gray-900"
        >
          <i className="ri-bar-chart-box-line text-xl"></i>
          <span className="text-sm font-medium">Voir les analyses</span>
        </button>

        <button
          onClick={() => navigate('/admin/customers')}
          className="w-full flex items-center gap-4 p-4 rounded-xl text-gray-700 ring-1 ring-gray-900/10 transition hover:ring-gray-900/30 hover:text-gray-900"
        >
          <i className="ri-user-line text-xl"></i>
          <span className="text-sm font-medium">Gérer les clients</span>
        </button>
      </div>
    </div>
  );
}
