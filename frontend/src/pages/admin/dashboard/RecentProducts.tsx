import { useNavigate } from 'react-router-dom';

export interface RecentProduct {
  id: number;
  name: string;
  image: string;
  price: number | string;
  is_active: boolean;
}

export default function RecentProducts({ products }: { products: RecentProduct[] }) {
  const navigate = useNavigate();
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <i className="ri-shopping-bag-line text-xl text-green-600"></i>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Produits récents</h3>
            <p className="text-sm text-gray-600">Derniers produits ajoutés</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/admin/catalog')}
          className="text-brand hover:text-brand-hover text-sm font-medium flex items-center gap-1 transition-colors"
        >
          Voir tout <i className="ri-arrow-right-line"></i>
        </button>
      </div>
      <div className="space-y-3">
        {products.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-shopping-bag-line text-3xl text-gray-400"></i>
            </div>
            <p className="text-gray-500 font-medium">Aucun produit trouvé</p>
            <p className="text-sm text-gray-400 mt-1">Les nouveaux produits apparaîtront ici</p>
          </div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors border border-gray-100">
              <img
                src={product.image}
                alt={product.name}
                className="w-14 h-14 object-cover rounded-lg"
              />
              <div className="flex-1">
                <div className="text-sm font-semibold text-gray-800">{product.name}</div>
                <div className="text-sm font-bold text-brand">{Number(product.price).toLocaleString('fr-FR')} FCFA</div>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                product.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                {product.is_active ? 'Actif' : 'Inactif'}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
