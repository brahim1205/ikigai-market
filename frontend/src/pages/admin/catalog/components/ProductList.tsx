import { AdminTable } from 'components/admin';
import type { Category, Product } from '../types';
import type { ViewMode } from './CatalogFilters';

interface ProductListProps {
  loading: boolean;
  products: Product[];
  categories: Category[];
  viewMode: ViewMode;
  selected: number[];
  onToggleSelect: (id: number) => void;
  onToggleActive: (product: Product) => void;
  onEdit: (product: Product) => void;
  onMarkOutOfStock: (product: Product) => void;
  onResetFilters: () => void;
}

/** Liste des produits du catalogue, en tableau ou en grille. */
export default function ProductList({
  loading,
  products,
  categories,
  viewMode,
  selected,
  onToggleSelect,
  onToggleActive,
  onEdit,
  onMarkOutOfStock,
  onResetFilters,
}: ProductListProps) {
  return (
  <div className="bg-white rounded-2xl overflow-hidden ring-1 ring-gray-900/5">
    {loading ? (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={`skeleton-${index}`} className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-200 rounded"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              <div className="w-20 h-8 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    ) : products.length === 0 ? (
      <div className="p-12 text-center">
        <i className="ri-shopping-bag-line text-6xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Aucun produit trouvé</h3>
        <p className="text-gray-600 mb-6">Aucun produit ne correspond à vos critères de recherche.</p>
        <button
          onClick={onResetFilters}
          className="px-6 py-3 bg-brand text-white rounded-full hover:bg-brand-hover transition-colors font-semibold cursor-pointer whitespace-nowrap"
        >
          Réinitialiser les filtres
        </button>
      </div>
    ) : viewMode === 'table' ? (
      <AdminTable
        columns={[
          { key: 'select', header: '', render: (_: any, item: any) => (
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={() => onToggleSelect(item.id)}
              className="w-4 h-4 text-brand border-gray-300 rounded focus:ring-brand cursor-pointer"
            />
          )},
          { key: 'name', header: 'Nom', render: (_: any, item: any) => (
            <div className="flex items-center gap-3">
              <img
                src={item.image}
                alt={item.name}
                className="w-12 h-12 object-cover rounded"
              />
              <div>
                <div className="text-sm font-medium text-gray-900">{item.name}</div>
                <div className="text-xs text-gray-500">{item.description?.slice(0, 50)}...</div>
              </div>
            </div>
          )},
          { key: 'category', header: 'Catégorie', render: (_: any, item: any) => (
            categories.find(c => c.id === item.category_id)?.name || 'N/A'
          )},
          { key: 'price', header: 'Prix', render: (_: any, item: any) => (
            <div>
              <div className="text-sm font-semibold text-gray-900">{(Number.parseFloat(item.price) || 0).toFixed(0)} FCFA</div>
              {item.discount && (
                <div className="text-xs text-green-600">-{Number.parseFloat(item.discount) || 0}%</div>
              )}
            </div>
          )},
          { key: 'stock', header: 'Stock', render: (_: any, item: any) => (
            <span className={`text-sm font-medium ${
              item.stock === 0 ? 'text-red-600' :
              item.stock <= 10 ? 'text-yellow-600' : 'text-green-600'
            }`}>
              {item.stock === 0 ? 'Rupture' : item.stock}
            </span>
          )},
          { key: 'status', header: 'Statut', render: (_: any, item: any) => (
            <button
              onClick={() => onToggleActive(item)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                item.is_active
                  ? 'bg-green-100 text-green-800 hover:bg-green-200'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              {item.is_active ? 'Actif' : 'Inactif'}
            </button>
          )},
          { key: 'actions', header: '', render: (_: any, item: any) => (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onEdit(item)}
                className="w-8 h-8 flex items-center justify-center hover:bg-blue-100 text-blue-600 rounded transition-colors cursor-pointer"
                title="Modifier le produit"
                aria-label="Modifier le produit"
              >
                <i className="ri-edit-line"></i>
              </button>
              <button
                onClick={() => onMarkOutOfStock(item)}
                disabled={item.stock === 0}
                className="w-8 h-8 flex items-center justify-center hover:bg-red-100 text-red-600 rounded transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Marquer en rupture de stock"
                aria-label="Marquer en rupture de stock"
              >
                <i className="ri-alert-line"></i>
              </button>
            </div>
          )}
        ]}
        data={products}
      />
    ) : (
      /* Vue grille */
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map(product => (
            <div
              key={product.id}
              className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
                <input
                  type="checkbox"
                  checked={selected.includes(product.id)}
                  onChange={() => onToggleSelect(product.id)}
                  className="absolute top-2 left-2 w-4 h-4 text-brand border-gray-300 rounded focus:ring-brand cursor-pointer"
                />
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-gray-900 mb-1">{product.name}</h4>
                <p className="text-lg font-bold text-brand mb-2">{(Number.parseFloat(product.price.toString()) || 0).toFixed(0)} FCFA</p>
                <div className="flex items-center justify-between text-sm mb-3">
                  <span className={`${product.is_active ? 'text-green-600' : 'text-red-600'} font-medium`}>
                    {product.is_active ? 'Actif' : 'Inactif'}
                  </span>
                  <div className="flex items-center gap-2">
                    {product.is_featured && (
                      <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                        <i className="ri-star-fill mr-1"></i>Vedette
                      </span>
                    )}
                    <span className={product.stock === 0 ? 'text-red-600 font-medium' : 'text-gray-500'}>
                      {product.stock === 0 ? 'Rupture' : product.stock}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onEdit(product)}
                    className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 rounded-lg transition-colors text-sm font-medium cursor-pointer border border-gray-200"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => onMarkOutOfStock(product)}
                    disabled={product.stock === 0}
                    className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors text-sm font-medium cursor-pointer border border-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Rupture
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
  );
}
