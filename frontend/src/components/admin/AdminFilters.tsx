import React from 'react';

interface FilterOption {
  value: string;
  label: string;
}

interface AdminFiltersProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: Array<{
    key: string;
    label: string;
    value: string;
    options: FilterOption[];
    onChange: (value: string) => void;
  }>;
  sortOptions?: FilterOption[];
  sortValue: string;
  sortOrder: 'asc' | 'desc';
  onSortChange: (value: string) => void;
  onSortOrderChange: (order: 'asc' | 'desc') => void;
  actions?: React.ReactNode;
}

export function AdminFilters({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Rechercher...",
  filters = [],
  sortOptions = [],
  sortValue,
  sortOrder,
  onSortChange,
  onSortOrderChange,
  actions
}: AdminFiltersProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Recherche */}
        <div className="flex-1 relative max-w-md">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand focus:border-transparent"
          />
        </div>

        {/* Filtres */}
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <div key={filter.key} className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">{filter.label}</label>
              <select
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                className="px-3 py-2 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Tri */}
        {sortOptions.length > 0 && (
          <div className="flex items-end gap-2">
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">Trier par</label>
              <select
                value={sortValue}
                onChange={(e) => onSortChange(e.target.value)}
                className="px-3 py-2 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => onSortOrderChange(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 rounded-xl hover:bg-gray-50 mb-0 border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
              title={`Trier ${sortOrder === 'asc' ? 'décroissant' : 'croissant'}`}
            >
              <i className={`ri-sort-${sortOrder === 'asc' ? 'asc' : 'desc'} text-sm`}></i>
            </button>
          </div>
        )}

        {/* Actions */}
        {actions && (
          <div className="flex items-end">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}