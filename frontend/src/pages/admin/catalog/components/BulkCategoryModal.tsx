import Modal from 'components/ui/Modal';
import type { Category } from '../types';

interface BulkCategoryModalProps {
  selectedCount: number;
  categories: Category[];
  categoriesLoading: boolean;
  value: string;
  onValueChange: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

/** Modale de changement de catégorie pour une sélection de produits. */
export default function BulkCategoryModal({
  selectedCount,
  categories,
  categoriesLoading,
  value,
  onValueChange,
  onConfirm,
  onClose,
}: BulkCategoryModalProps) {
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Changer la catégorie"
      size="md"
    >
      <div className="space-y-4">
        <p className="text-gray-600">
          Sélectionnez la nouvelle catégorie pour les {selectedCount} produit(s) sélectionné(s).
        </p>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Nouvelle catégorie
          </label>
          <select
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-sm cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
          >
            <option value="">
              {categoriesLoading ? 'Chargement des catégories...' : 'Sélectionner une catégorie'}
            </option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-4 pt-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={!value}
            className="flex-1 px-4 py-2 bg-brand text-white rounded-full hover:bg-brand-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Changer la catégorie
          </button>
        </div>
      </div>
    </Modal>
  );
}
