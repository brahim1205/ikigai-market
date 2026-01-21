import React from 'react';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (value: any, item: T) => React.ReactNode;
  className?: string;
}

interface AdminTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: string;
  onRowClick?: (item: T) => void;
  selectable?: boolean;
  selectedItems?: T[];
  onSelectionChange?: (selected: T[]) => void;
  getItemId?: (item: T) => string | number;
}

export function AdminTable<T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  emptyMessage = "Aucune donnée trouvée",
  emptyIcon = "ri-inbox-line",
  onRowClick,
  selectable = false,
  selectedItems = [],
  onSelectionChange,
  getItemId = (item) => item.id
}: AdminTableProps<T>) {
  const handleSelectAll = () => {
    if (selectedItems.length === data.length) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(data);
    }
  };

  const handleSelectItem = (item: T) => {
    const id = getItemId(item);
    const isSelected = selectedItems.some(selected => getItemId(selected) === id);

    if (isSelected) {
      onSelectionChange?.(selectedItems.filter(selected => getItemId(selected) !== id));
    } else {
      onSelectionChange?.([...selectedItems, item]);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#F8F9FA] border-b border-gray-200">
            <tr>
              {selectable && <th className="px-4 py-3 text-left w-12"></th>}
              {columns.map((column, index) => (
                <th key={index} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>
                {selectable && <td className="px-4 py-4"><div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div></td>}
                {columns.map((_, colIndex) => (
                  <td key={colIndex} className="px-4 py-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <i className={`${emptyIcon} text-6xl text-gray-300 mb-4`}></i>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune donnée</h3>
        <p className="text-gray-600">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <table className="w-full">
        <thead className="bg-[#F8F9FA] border-b border-gray-200">
          <tr>
            {selectable && (
              <th className="px-4 py-3 text-left w-12">
                <input
                  type="checkbox"
                  checked={selectedItems.length === data.length && data.length > 0}
                  onChange={handleSelectAll}
                  className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                />
              </th>
            )}
            {columns.map((column, index) => (
              <th key={index} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.map((item, index) => (
            <tr
              key={getItemId(item) || index}
              className={`hover:bg-gray-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
              onClick={() => onRowClick?.(item)}
            >
              {selectable && (
                <td className="px-4 py-4">
                  <input
                    type="checkbox"
                    checked={selectedItems.some(selected => getItemId(selected) === getItemId(item))}
                    onChange={() => handleSelectItem(item)}
                    className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                  />
                </td>
              )}
              {columns.map((column, colIndex) => (
                <td key={colIndex} className={`px-4 py-4 ${column.className || ''}`}>
                  {column.render
                    ? column.render(item[column.key as keyof T], item)
                    : String(item[column.key as keyof T] || '')
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}