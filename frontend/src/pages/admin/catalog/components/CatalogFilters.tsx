import { SORT_OPTIONS, STATUS_OPTIONS, STOCK_OPTIONS, type ProductFilters } from '../types';

export type ViewMode = 'table' | 'grid';

export interface BulkActions {
  activate: () => void;
  deactivate: () => void;
  changeCategory: () => void;
  markOutOfStock: () => void;
  remove: () => void;
}

interface CatalogFiltersProps {
  filters: ProductFilters;
  categoryNames: string[];
  onChange: (patch: Partial<ProductFilters>) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  selectedCount: number;
  bulk: BulkActions;
}

/** Recherche, filtres, tri, mode d'affichage et actions en lot du catalogue. */
export default function CatalogFilters({
  filters,
  categoryNames,
  onChange,
  viewMode,
  onViewModeChange,
  selectedCount,
  bulk,
}: CatalogFiltersProps) {
  return (
  <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6">
      {/* Recherche */}
      <div className="xl:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-2">Recherche</label>
        <div className="relative">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
          <input
            type="text"
            placeholder="Nom ou description..."
            value={filters.searchQuery}
            onChange={(e) => onChange({ searchQuery: e.target.value })}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
          />
        </div>
      </div>

      {/* Catégorie */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label>
        <select
          value={filters.selectedCategory}
          onChange={(e) => onChange({ selectedCategory: e.target.value })}
          className="w-full px-3 py-2 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          {categoryNames.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Statut */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
        <select
          value={filters.statusFilter}
          onChange={(e) => onChange({ statusFilter: e.target.value })}
          className="w-full px-3 py-2 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          {STATUS_OPTIONS.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>

      {/* Stock */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Stock</label>
        <select
          value={filters.stockFilter}
          onChange={(e) => onChange({ stockFilter: e.target.value })}
          className="w-full px-3 py-2 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          {STOCK_OPTIONS.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>

      {/* Prix min/max */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Prix (FCFA)</label>
        <div className="flex gap-1">
          <input
            type="number"
            placeholder="Min"
            value={filters.priceRange.min}
            onChange={(e) => onChange({ priceRange: { ...filters.priceRange, min: e.target.value } })}
            className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-brand focus:border-transparent"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.priceRange.max}
            onChange={(e) => onChange({ priceRange: { ...filters.priceRange, max: e.target.value } })}
            className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-brand focus:border-transparent"
          />
        </div>
      </div>
    </div>

    {/* Tri et actions */}
    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Trier par:</label>
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value })}
            className="px-3 py-1 border border-gray-300 rounded text-sm cursor-pointer"
          >
            {SORT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button
            onClick={() => onChange({ sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc' })}
            aria-label="Inverser l'ordre de tri"
            className="p-1 border border-gray-300 rounded hover:bg-gray-50"
          >
            <i className={`ri-sort-${filters.sortOrder === 'asc' ? 'asc' : 'desc'} text-sm`}></i>
          </button>
        </div>

        {/* Mode d'affichage */}
        <div className="flex items-center gap-1 border border-gray-300 rounded">
          <button
            onClick={() => onViewModeChange('table')}
            aria-label="Vue tableau"
            className={`p-2 ${viewMode === 'table' ? 'bg-brand text-white' : 'hover:bg-gray-50'}`}
          >
            <i className="ri-list-check text-sm"></i>
          </button>
          <button
            onClick={() => onViewModeChange('grid')}
            aria-label="Vue grille"
            className={`p-2 ${viewMode === 'grid' ? 'bg-brand text-white' : 'hover:bg-gray-50'}`}
          >
            <i className="ri-layout-grid-line text-sm"></i>
          </button>
        </div>
      </div>

      {/* Actions en lot */}
      {selectedCount > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">{selectedCount} sélectionné(s)</span>
          <div className="flex gap-1">
            <button
              onClick={bulk.activate}
              className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 transition-colors"
            >
              Activer
            </button>
            <button
              onClick={bulk.deactivate}
              className="px-3 py-1 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600 transition-colors"
            >
              Désactiver
            </button>
            <button
              onClick={bulk.changeCategory}
              className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 transition-colors"
            >
              Changer cat.
            </button>
            <button
              onClick={bulk.markOutOfStock}
              className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
            >
              Rupture
            </button>
            <button
              onClick={bulk.remove}
              className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition-colors"
            >
              Supprimer
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
  );
}
