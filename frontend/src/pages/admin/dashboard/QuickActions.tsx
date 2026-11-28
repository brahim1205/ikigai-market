import { useNavigate } from 'react-router-dom';

export default function QuickActions() {
  const navigate = useNavigate();
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
          <i className="ri-flashlight-line text-xl text-purple-600"></i>
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800">Actions rapides</h3>
          <p className="text-sm text-gray-600">Accès rapide aux fonctionnalités</p>
        </div>
      </div>
      <div className="space-y-3">
        <button
          onClick={() => navigate('/admin/catalog')}
          className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-brand to-brand-hover text-white rounded-lg hover:from-brand-hover hover:to-[#D45A02] transition-all transform hover:scale-[1.02] shadow-sm"
        >
          <i className="ri-add-line text-xl"></i>
          <span className="text-sm font-medium">Ajouter un produit</span>
        </button>

        <button
          onClick={() => navigate('/admin/categories')}
          className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-brand hover:text-brand transition-all hover:shadow-sm"
        >
          <i className="ri-folder-line text-xl"></i>
          <span className="text-sm font-medium">Gérer les catégories</span>
        </button>

        <button
          onClick={() => navigate('/admin/analytics')}
          className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-blue-500 hover:text-blue-600 transition-all hover:shadow-sm"
        >
          <i className="ri-bar-chart-box-line text-xl"></i>
          <span className="text-sm font-medium">Voir les analyses</span>
        </button>

        <button
          onClick={() => navigate('/admin/customers')}
          className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-green-500 hover:text-green-600 transition-all hover:shadow-sm"
        >
          <i className="ri-user-line text-xl"></i>
          <span className="text-sm font-medium">Gérer les clients</span>
        </button>
      </div>
    </div>
  );
}
