import { useEffect, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { AdminModal, Switch, adminButton } from '../../../../components/admin/AdminUI';
import { Field, TextArea, TextInput } from '../../../../components/ui/Form';
import { formatCategoryName, sizedImage } from '../../../../lib/product';
import {
  generateSlug,
  validateCategoryForm,
  validateImageFile,
  type CategoryFormData,
} from '../categoryOptions';

interface CategoryFormModalProps {
  isEditing: boolean;
  initial: CategoryFormData;
  /** Image actuelle du rayon (modification) */
  currentImage: string | null;
  saving: boolean;
  onSubmit: (data: CategoryFormData, image: File | null) => void;
  onClose: () => void;
}

/** Création / modification d'un rayon : nom, adresse, description, ordre, visibilité, image. */
export default function CategoryFormModal({ isEditing, initial, currentImage, saving, onSubmit, onClose }: CategoryFormModalProps) {
  const [form, setForm] = useState<CategoryFormData>(initial);
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [errors, setErrors] = useState<Partial<Record<keyof CategoryFormData, string>>>({});
  const [image, setImage] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!image) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const set = <K extends keyof CategoryFormData>(key: K, value: CategoryFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateCategoryForm(form);
    setErrors(found);
    if (Object.keys(found).length === 0 && !imageError) onSubmit({ ...form, name: form.name.trim() }, image);
  };

  const shownImage = preview ?? (currentImage ? sizedImage(currentImage, 400) : null);

  return (
    <AdminModal
      title={isEditing ? 'Modifier le rayon' : 'Nouveau rayon'}
      subtitle="Les rayons regroupent les produits dans la boutique et le catalogue."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            Annuler
          </button>
          <button type="submit" form="category-form" disabled={saving} className={adminButton.primary}>
            {saving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Créer le rayon'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="grid gap-6 sm:grid-cols-[1fr_12rem]">
        <div className="space-y-5">
          <Field label="Nom du rayon" error={errors.name} hint={form.name ? `Affiché « ${formatCategoryName(form.name)} » sur le site.` : undefined}>
            {(ids) => (
              <TextInput
                {...ids}
                autoFocus
                value={form.name}
                maxLength={100}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({ ...prev, name, slug: slugTouched ? prev.slug : generateSlug(name) }));
                  setErrors((prev) => ({ ...prev, name: undefined, slug: undefined }));
                }}
                placeholder="Ex. Fruits de mer"
              />
            )}
          </Field>

          <Field label="Identifiant" error={errors.slug} hint="Utilisé dans les liens du catalogue, créé à partir du nom.">
            {(ids) => (
              <div className="flex rounded-xl ring-1 ring-inset ring-gray-900/15 focus-within:ring-2 focus-within:ring-gray-900">
                <span className="flex items-center pl-4 text-sm text-gray-400">?category=</span>
                <input
                  {...ids}
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', generateSlug(e.target.value) || e.target.value.toLowerCase());
                  }}
                  className="h-12 min-w-0 flex-1 rounded-r-xl border-0 bg-transparent pl-1 pr-4 text-[15px] focus:outline-none focus:ring-0"
                />
              </div>
            )}
          </Field>

          <Field label="Description" optional error={errors.description} hint={`${form.description.length}/500`}>
            {(ids) => <TextArea {...ids} rows={3} maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} />}
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Ordre d’affichage" error={errors.display_order} hint="0 = en premier">
              {(ids) => (
                <TextInput {...ids} type="number" min={0} step={1} inputMode="numeric" value={form.display_order} onChange={(e) => set('display_order', e.target.value)} />
              )}
            </Field>
            <div>
              <p className="mb-1.5 text-sm font-medium text-gray-900">Visible sur la boutique</p>
              <div className="flex h-12 items-center gap-3">
                <Switch checked={form.is_active} onChange={(v) => set('is_active', v)} label="Visible sur la boutique" />
                <span className="text-sm text-gray-600">{form.is_active ? 'Oui' : 'Non, masqué'}</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-gray-900">
            Image <span className="font-normal text-gray-400">· facultatif</span>
          </p>
          <label className="group relative grid aspect-[4/5] cursor-pointer place-items-center overflow-hidden rounded-2xl bg-gray-50 ring-1 ring-inset ring-gray-900/10 transition hover:ring-gray-900/30 focus-within:ring-2 focus-within:ring-gray-900">
            {shownImage ? (
              <img src={shownImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2 px-4 text-center text-xs text-gray-500">
                <ImagePlus className="h-7 w-7 text-gray-400" aria-hidden="true" />
                Ajouter une photo
              </span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                e.target.value = '';
                if (!file) return;
                const err = validateImageFile(file);
                setImageError(err ?? '');
                if (!err) setImage(file);
              }}
            />
          </label>
          {image && (
            <button type="button" onClick={() => setImage(null)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-red-600">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Retirer la nouvelle photo
            </button>
          )}
          <p className={`mt-2 text-xs ${imageError ? 'text-red-600' : 'text-gray-500'}`} role={imageError ? 'alert' : undefined}>
            {imageError || 'Sans photo, le site utilise celle d’un produit du rayon. JPG, PNG ou WebP, 2 Mo max.'}
          </p>
        </div>
      </form>
    </AdminModal>
  );
}
