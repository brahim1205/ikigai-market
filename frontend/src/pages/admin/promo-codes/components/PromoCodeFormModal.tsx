import type { Dispatch, FormEvent, SetStateAction } from 'react';

export interface PromoCodeFormData {
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: string;
  minimum_amount: string;
  maximum_discount: string;
  usage_limit: string;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

interface PromoCodeFormModalProps {
  isEditing: boolean;
  formData: PromoCodeFormData;
  setFormData: Dispatch<SetStateAction<PromoCodeFormData>>;
  formErrors: Record<string, string>;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

/** Modale de création / modification d'un code promo. */
export default function PromoCodeFormModal({
  isEditing,
  formData,
  setFormData,
  formErrors,
  onSubmit,
  onClose,
}: PromoCodeFormModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {isEditing ? 'Modifier le code promo' : 'Créer un code promo'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <i className="ri-close-line text-2xl"></i>
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Code promo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  className="w-full px-4 py-3 rounded-xl uppercase font-mono border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="ETE2024"
                />
                {formErrors.code && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.code}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type de remise <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.discount_type}
                  onChange={(e) => setFormData(prev => ({ ...prev, discount_type: e.target.value as 'percentage' | 'fixed' }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="percentage">Pourcentage (%)</option>
                  <option value="fixed">Montant fixe (FCFA)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Valeur de remise <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.discount_value}
                  onChange={(e) => setFormData(prev => ({ ...prev, discount_value: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder={formData.discount_type === 'percentage' ? '15' : '5000'}
                  min="0"
                  step={formData.discount_type === 'percentage' ? '0.01' : '1'}
                />
                {formErrors.discount_value && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.discount_value}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant minimum d'achat
                </label>
                <input
                  type="number"
                  value={formData.minimum_amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, minimum_amount: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="10000"
                  min="0"
                />
                {formErrors.minimum_amount && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.minimum_amount}</p>
                )}
              </div>
            </div>

            {formData.discount_type === 'percentage' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Remise maximum (FCFA)
                </label>
                <input
                  type="number"
                  value={formData.maximum_discount}
                  onChange={(e) => setFormData(prev => ({ ...prev, maximum_discount: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="10000"
                  min="0"
                />
                {formErrors.maximum_discount && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.maximum_discount}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Limite d'utilisation
                </label>
                <input
                  type="number"
                  value={formData.usage_limit}
                  onChange={(e) => setFormData(prev => ({ ...prev, usage_limit: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="100"
                  min="1"
                />
                {formErrors.usage_limit && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.usage_limit}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Statut
                </label>
                <div className="flex items-center gap-3 mt-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                      className="w-4 h-4 text-brand border-gray-300 rounded focus:ring-brand"
                    />
                    <span className="text-sm text-gray-700">Actif</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date de début <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.valid_from}
                  onChange={(e) => setFormData(prev => ({ ...prev, valid_from: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
                {formErrors.valid_from && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.valid_from}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date de fin <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.valid_until}
                  onChange={(e) => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
                {formErrors.valid_until && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.valid_until}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-6 py-3 bg-brand text-white rounded-full hover:bg-brand-hover transition-colors font-semibold cursor-pointer"
              >
                {isEditing ? 'Modifier' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
