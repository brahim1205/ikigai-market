import type { ChangeEvent, FormEvent } from 'react';
import {
  COLOR_OPTIONS,
  SIZE_OPTIONS,
  WEIGHT_OPTIONS,
  type Category,
  type ProductFormData,
  type ProductFormValue,
} from '../types';
import OptionPicker from './OptionPicker';

interface ProductFormModalProps {
  isEditing: boolean;
  formData: ProductFormData;
  categories: Category[];
  categoriesLoading: boolean;
  saving: boolean;
  onChange: (field: keyof ProductFormData, value: ProductFormValue) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
  onImageChange: (e: ChangeEvent<HTMLInputElement>, index: number) => void;
  onRemoveImage: (index: number) => void;
}

/** Modale de création / modification d'un produit. */
export default function ProductFormModal({
  isEditing,
  formData,
  categories,
  categoriesLoading,
  saving,
  onChange,
  onSubmit,
  onClose,
  onImageChange,
  onRemoveImage,
}: ProductFormModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 overflow-y-auto py-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full p-6 my-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-white text-xl"></i>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">
              {isEditing ? 'Modifier le produit' : 'Créer un produit'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-2xl"></i>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informations de base */}
            <div className="md:col-span-2">
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <i className="ri-information-line text-brand"></i> Informations de base
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <i className="ri-price-tag-3-line text-gray-500"></i> Nom du produit *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: iPhone 15 Pro Max"
                      value={formData.name}
                      onChange={(e) => onChange('name', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <i className="ri-archive-line text-gray-500"></i> Stock *
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 50"
                      value={formData.stock}
                      onChange={(e) => onChange('stock', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Prix et remises */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <i className="ri-money-dollar-circle-line text-blue-600"></i> Prix et remises
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prix de vente (FCFA) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 150000"
                    value={formData.price}
                    onChange={(e) => onChange('price', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prix barré (FCFA) - Laissez vide si pas de remise</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 180000"
                    value={formData.original_price}
                    onChange={(e) => onChange('original_price', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Remise (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 15"
                    value={formData.discount}
                    onChange={(e) => onChange('discount', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Catégorie et unité */}
            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <i className="ri-folder-line text-green-600"></i>
                Organisation
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => onChange('category_id', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm cursor-pointer"
                    disabled={categoriesLoading}
                  >
                    <option value="">
                      {categoriesLoading ? 'Chargement des catégories...' : 'Sélectionner une catégorie'}
                    </option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id} data-testid={`category-option-${cat.id}`}>
                        {cat.name} (id: {cat.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unité de mesure</label>
                  <input
                    type="text"
                    list="product-unit-options"
                    value={formData.unit}
                    onChange={(e) => onChange('unit', e.target.value)}
                    placeholder="Ex: pièce, kg, 5kg, litre, pack"
                    maxLength={20}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
                    required
                  />
                  <datalist id="product-unit-options">
                    <option value="pièce" />
                    <option value="kg" />
                    <option value="5kg" />
                    <option value="litre" />
                    <option value="5L" />
                    <option value="pack" />
                  </datalist>
                  <p className="text-xs text-gray-500 mt-1">
                    Exemple: pour afficher 10000 FCFA/5kg, mettez 5kg.
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <i className="ri-file-text-line text-gray-500"></i>
                Description du produit
              </label>
              <textarea
                placeholder="Décrivez les caractéristiques, avantages et spécifications de votre produit..."
                value={formData.description}
                onChange={(e) => onChange('description', e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm"
              />
            </div>

            {/* Images du produit */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                <i className="ri-image-line text-gray-500"></i>
                Photos du produit *
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((index) => (
                  <div key={`image-slot-${index}`} className="relative">
                    <div className="aspect-square border-2 border-dashed border-gray-300 rounded-lg overflow-hidden hover:border-brand transition-colors">
                      {formData.imagePreviews[index] ? (
                        <div className="relative h-full">
                          <img
                            src={formData.imagePreviews[index]}
                            alt={`Photo ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveImage(index)}
                            className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                          >
                            <i className="ri-close-line text-xs"></i>
                          </button>
                          {index === 0 && (
                            <div className="absolute bottom-2 left-2 bg-brand text-white text-xs px-2 py-1 rounded">
                              Principale
                            </div>
                          )}
                        </div>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer text-gray-400 hover:text-brand transition-colors">
                          <i className="ri-camera-line text-2xl mb-2"></i>
                          <span className="text-xs text-center">
                            {index === 0 ? 'Photo principale *' : `Photo ${index + 1} (optionnel)`}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => onImageChange(e, index)}
                            className="hidden"
                            required={index === 0 && !isEditing}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Formats acceptés: JPG, PNG, GIF. Taille maximale: 5MB par image.
              </p>
            </div>

            {/* Options de variantes */}
            <div className="md:col-span-2">
              <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg p-4 border border-orange-100">
                <div className="flex items-center gap-2 mb-4">
                  <i className="ri-settings-3-line text-orange-600"></i>
                  <span className="text-sm font-semibold text-gray-800">Options de produit (Variantes)</span>
                </div>
                
                {/* Toggle pour activer les variantes */}
                <label className="flex items-center gap-3 cursor-pointer mb-4 pb-4 border-b border-orange-200">
                  <input
                    type="checkbox"
                    checked={formData.hasVariants}
                    onChange={(e) => onChange('hasVariants', e.target.checked)}
                    className="w-5 h-5 text-brand border-gray-300 rounded focus:ring-brand cursor-pointer"
                  />
                  <span className="text-sm font-medium text-gray-700">Ce produit a des options (couleurs, tailles, poids)</span>
                </label>

                {formData.hasVariants && (
                  <div className="space-y-4">
                    <OptionPicker
                      label="Couleurs disponibles"
                      options={COLOR_OPTIONS}
                      selected={formData.colors}
                      onChange={(values) => onChange('colors', values)}
                      activeClass="bg-orange-500 text-white border-orange-500"
                      hoverClass="hover:border-orange-400"
                      countLabel="couleur(s) sélectionnée(s)"
                    />
                    <OptionPicker
                      label="Tailles disponibles"
                      options={SIZE_OPTIONS}
                      selected={formData.sizes}
                      onChange={(values) => onChange('sizes', values)}
                      activeClass="bg-blue-500 text-white border-blue-500"
                      hoverClass="hover:border-blue-400"
                      countLabel="taille(s) sélectionnée(s)"
                    />
                    <OptionPicker
                      label="Poids disponibles"
                      options={WEIGHT_OPTIONS}
                      selected={formData.weights}
                      onChange={(values) => onChange('weights', values)}
                      activeClass="bg-green-500 text-white border-green-500"
                      hoverClass="hover:border-green-400"
                      countLabel="poids sélectionné(s)"
                    />

                    {/* Résumé des variantes */}
                    {(formData.colors.length > 0 || formData.sizes.length > 0 || formData.weights.length > 0) && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <p className="text-xs font-medium text-gray-700 mb-1">
                          <i className="ri-information-line mr-1"></i>
                          Variantes générées automatiquement:
                        </p>
                        <p className="text-xs text-gray-500">
                          {Math.max(1, formData.colors.length) * Math.max(1, formData.sizes.length) * Math.max(1, formData.weights.length)} combinaison(s) possible(s)
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Statut */}
            <div className="md:col-span-2">
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => onChange('is_active', e.target.checked)}
                    className="w-5 h-5 text-brand border-gray-300 rounded focus:ring-brand cursor-pointer"
                  />
                  <div className="flex items-center gap-2">
                    <i className="ri-eye-line text-gray-500"></i>
                    <span className="text-sm font-medium text-gray-700">Produit visible sur la boutique</span>
                  </div>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => onChange('is_featured', e.target.checked)}
                    className="w-5 h-5 text-brand border-gray-300 rounded focus:ring-brand cursor-pointer"
                  />
                  <div className="flex items-center gap-2">
                    <i className="ri-star-line text-gray-500"></i>
                    <span className="text-sm font-medium text-gray-700">Produit en vedette (apparaît dans "Produits en vedette")</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
            >
              <i className="ri-close-line"></i> Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <i className="ri-loader-4-line animate-spin"></i> Enregistrement...
                </>
              ) : (
                <>
                  <i className="ri-save-line"></i> {isEditing ? 'Mettre à jour' : 'Créer le produit'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
