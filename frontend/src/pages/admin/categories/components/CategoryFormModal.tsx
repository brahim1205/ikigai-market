import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import {
  COLOR_OPTIONS,
  ICON_OPTIONS,
  generateSlug,
  iconComponents,
  renderIcon,
  type CategoryFormData,
} from '../categoryOptions';

interface CategoryFormModalProps {
  isEditing: boolean;
  formData: CategoryFormData;
  setFormData: Dispatch<SetStateAction<CategoryFormData>>;
  slugManuallyModified: boolean;
  onSlugEdited: () => void;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

/** Modale de création / modification d'une catégorie. */
export default function CategoryFormModal({
  isEditing,
  formData,
  setFormData,
  slugManuallyModified,
  onSlugEdited,
  saving,
  onSubmit,
  onClose,
}: CategoryFormModalProps) {
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-medium text-gray-900">
            {isEditing ? 'Modifier la catégorie' : 'Créer une catégorie'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 focus:outline-none"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <form onSubmit={onSubmit} className="p-4 space-y-4">
          {/* Name & Slug - Same row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de la catégorie *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  const newName = e.target.value;
                  setFormData(prev => ({ ...prev, name: newName }));
                  // Générer automatiquement le slug si pas encore modifié manuellement
                  if (!slugManuallyModified) {
                    setFormData(prev => ({ ...prev, slug: generateSlug(newName) }));
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                placeholder="Ex: Fruits & Légumes"
                required
              />
            </div>

            {/* Slug */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug (URL) *
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                  /
                </span>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, slug: e.target.value }));
                    onSlugEdited();
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                  placeholder="fruits-legumes"
                  required
                />
              </div>
            </div>
          </div>

          {/* Icon Selection - Dépliable */}
          <div>
            <button
              type="button"
              onClick={() => setShowIconPicker(!showIconPicker)}
              className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100"
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700">Icône *</span>
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${formData.color} flex items-center justify-center`}>
                  {renderIcon(formData.icon, 'w-5 h-5 text-white')}
                </div>
                <span className="text-sm text-gray-500">{formData.icon}</span>
              </div>
              <span className="text-gray-400">{showIconPicker ? '▲' : '▼'}</span>
            </button>
            
            {showIconPicker && (
              <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-md mt-2">
                {ICON_OPTIONS.map((option) => {
                  const IconComponent = iconComponents[option.value];
                  const isSelected = formData.icon === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, icon: option.value }));
                      }}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${
                        isSelected 
                          ? 'bg-orange-100 border-2 border-orange-500' 
                          : 'hover:bg-gray-100 border-2 border-transparent'
                      }`}
                      title={option.label}
                    >
                      <IconComponent className={`w-6 h-6 ${isSelected ? 'text-orange-600' : 'text-gray-600'}`} />
                      <span className="text-xs mt-1 text-gray-600 truncate w-full text-center">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Color Selection - Dépliable */}
          <div>
            <button
              type="button"
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100"
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700">Couleur *</span>
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${formData.color}`}></div>
                <span className="text-sm text-gray-500">{formData.color.replace('from-', '').replace(' to-', ' / ')}</span>
              </div>
              <span className="text-gray-400">{showColorPicker ? '▲' : '▼'}</span>
            </button>
            
            {showColorPicker && (
              <div className="grid grid-cols-5 gap-2 p-2 border border-gray-200 rounded-md mt-2">
                {COLOR_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, color: option.value }))}
                    className={`h-10 rounded-lg bg-gradient-to-br ${option.value} ${
                      formData.color === option.value ? 'ring-2 ring-offset-2 ring-gray-400' : ''
                    }`}
                    title={option.name}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Is Active */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
              className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
              Catégorie visible sur la boutique
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
            >
              {saving ? 'Enregistrement...' : (isEditing ? 'Mettre à jour' : 'Créer la catégorie')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
