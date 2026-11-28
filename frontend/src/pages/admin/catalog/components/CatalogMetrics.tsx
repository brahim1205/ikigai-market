import type { Product } from '../types';

export default function CatalogMetrics({ products }: { products: Product[] }) {
  const totalValue = products.reduce(
    (sum, p) => sum + (Number.parseFloat(p.price.toString()) || 0) * p.stock,
    0
  );

  return (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">Total produits</p>
          <p className="text-2xl font-bold text-gray-900">{products.length}</p>
        </div>
        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
          <i className="ri-shopping-bag-line text-2xl text-blue-600"></i>
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">Produits actifs</p>
          <p className="text-2xl font-bold text-gray-900">
            {products.filter(p => p.is_active).length}
          </p>
        </div>
        <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
          <i className="ri-check-line text-2xl text-green-600"></i>
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">En rupture</p>
          <p className="text-2xl font-bold text-gray-900">
            {products.filter(p => p.stock === 0).length}
          </p>
        </div>
        <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
          <i className="ri-alert-line text-2xl text-red-600"></i>
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">Valeur totale</p>
          <p className="text-2xl font-bold text-gray-900">
            {totalValue.toFixed(0)} FCFA
          </p>
        </div>
        <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
          <i className="ri-money-dollar-circle-line text-2xl text-purple-600"></i>
        </div>
      </div>
    </div>
  </div>
  );
}
