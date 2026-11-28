import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Star, X } from 'lucide-react';
import { AdminModal, Switch, adminButton } from '../../../../components/admin/AdminUI';
import { Field, FormAlert, Select, TextArea, TextInput } from '../../../../components/ui/Form';
import { formatCategoryName, formatPrice, sizedImage } from '../../../../lib/product';
import { COLOR_OPTIONS, SIZE_OPTIONS, WEIGHT_OPTIONS, type Category, type Product } from '../types';
import {
  EMPTY_DRAFT,
  MAX_PRODUCT_IMAGES,
  computeDiscount,
  draftFromProduct,
  parseAmount,
  validateDraft,
  validateProductImage,
  type DraftErrors,
  type GalleryItem,
  type ProductDraft,
} from '../productForm';
import { createProduct, fetchProductImages, updateProduct, type ProductImageRef } from '../saveProduct';
import OptionPicker from './OptionPicker';

interface ProductFormModalProps {
  /** Produit à modifier, ou null pour une création */
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  /** Appelé après un enregistrement réussi, avec d'éventuels avertissements sur les photos */
  onSaved: (message: string, warnings: string[]) => void;
}

const UNITS = ['kg', 'pièce', 'pack', 'litre', 'botte', 'sachet', '500g', '5kg', '5L'];

let keySeq = 0;

/** Création / modification d'un produit, photos comprises. */
export default function ProductFormModal({ product, categories, onClose, onSaved }: ProductFormModalProps) {
  const isEditing = !!product;
  const [draft, setDraft] = useState<ProductDraft>(() => (product ? draftFromProduct(product) : EMPTY_DRAFT));
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [originalImages, setOriginalImages] = useState<ProductImageRef[]>([]);
  const [imagesLoading, setImagesLoading] = useState(isEditing);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const galleryRef = useRef(gallery);
  galleryRef.current = gallery;

  // Photos actuelles du produit (avec leurs identifiants)
  useEffect(() => {
    if (!product) return;
    fetchProductImages(product.id)
      .then((images) => {
        setOriginalImages(images);
        setGallery(images.map((img) => ({ kind: 'existing', id: img.id, path: img.path })));
      })
      .catch(() => {
        if (product.image) setGallery([{ kind: 'existing', id: -1, path: product.image }]);
      })
      .finally(() => setImagesLoading(false));
  }, [product]);

  // Libère les aperçus locaux à la fermeture
  useEffect(
    () => () => galleryRef.current.forEach((g) => g.kind === 'new' && URL.revokeObjectURL(g.preview)),
    []
  );

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const problems: string[] = [];
    const added: GalleryItem[] = [];
    for (const file of Array.from(files)) {
      if (gallery.length + added.length >= MAX_PRODUCT_IMAGES) {
        problems.push(`${MAX_PRODUCT_IMAGES} photos maximum.`);
        break;
      }
      const err = validateProductImage(file);
      if (err) problems.push(err);
      else added.push({ kind: 'new', key: `new-${++keySeq}`, file, preview: URL.createObjectURL(file) });
    }
    setFileErrors(problems);
    if (added.length) {
      setGallery((prev) => [...prev, ...added]);
      setErrors((prev) => ({ ...prev, images: undefined }));
    }
  };

  const removeAt = (index: number) => {
    setGallery((prev) => {
      const item = prev[index];
      if (item?.kind === 'new') URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const makeMain = (index: number) => setGallery((prev) => [prev[index], ...prev.filter((_, i) => i !== index)]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateDraft(draft, gallery);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      if (product) {
        const warnings = await updateProduct(product.id, draft, gallery, originalImages);
        onSaved(`« ${draft.name.trim()} » mis à jour`, warnings);
      } else {
        await createProduct(draft, gallery);
        onSaved(`« ${draft.name.trim()} » ajouté au catalogue`, []);
      }
    } catch (err) {
      setSubmitError((err as Error).message || 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  };

  const price = parseAmount(draft.price);
  const original = parseAmount(draft.original_price);
  const discount = computeDiscount(price, original);
  const sortedCategories = [...categories].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

  return (
    <AdminModal
      size="xl"
      title={isEditing ? 'Modifier le produit' : 'Nouveau produit'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminButton.secondary}>
            Annuler
          </button>
          <button type="submit" form="product-form" disabled={saving || imagesLoading} className={adminButton.primary}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Ajouter au catalogue'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} noValidate className="space-y-8">
        {submitError && <FormAlert>{submitError}</FormAlert>}

        {/* Photos */}
        <section aria-labelledby="photos-title">
          <div className="flex items-baseline justify-between">
            <h3 id="photos-title" className="font-semibold text-gray-900">
              Photos
            </h3>
            <p className="text-xs text-gray-500">
              {gallery.length}/{MAX_PRODUCT_IMAGES} · la première est affichée en boutique
            </p>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {imagesLoading
              ? Array.from({ length: 2 }).map((_, i) => <li key={i} className="aspect-square animate-pulse rounded-2xl bg-gray-100" />)
              : gallery.map((item, index) => (
                  <li key={item.kind === 'new' ? item.key : `img-${item.id}`} className="group relative aspect-square overflow-hidden rounded-2xl bg-gray-100">
                    <img
                      src={item.kind === 'new' ? item.preview : sizedImage(item.path, 300)}
                      alt={`Photo ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {index === 0 ? (
                      <span className="absolute left-2 top-2 rounded-full bg-gray-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">Principale</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => makeMain(index)}
                        className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-gray-900 shadow-card hover:bg-white"
                      >
                        <Star className="h-3 w-3" aria-hidden="true" />
                        Mettre en principale
                      </button>
                    )}
                    {item.kind === 'new' && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">Nouvelle</span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeAt(index)}
                      aria-label={`Retirer la photo ${index + 1}`}
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-gray-700 shadow-card hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
            {!imagesLoading && gallery.length < MAX_PRODUCT_IMAGES && (
              <li>
                <label className="grid aspect-square cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-gray-300 text-center text-xs text-gray-500 transition hover:border-gray-900 hover:text-gray-900 focus-within:border-gray-900">
                  <span className="flex flex-col items-center gap-1.5 px-2">
                    <ImagePlus className="h-6 w-6" aria-hidden="true" />
                    Ajouter des photos
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </li>
            )}
          </ul>
          {(errors.images || fileErrors.length > 0) && (
            <div role="alert" className="mt-2 space-y-0.5 text-sm text-red-600">
              {errors.images && <p>{errors.images}</p>}
              {fileErrors.map((m) => (
                <p key={m}>{m}</p>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">JPG, PNG ou WebP, 5 Mo maximum par photo. Une photo carrée s’affiche le mieux.</p>
        </section>

        {/* Informations */}
        <section aria-labelledby="info-title" className="grid gap-5 sm:grid-cols-2">
          <h3 id="info-title" className="font-semibold text-gray-900 sm:col-span-2">
            Informations
          </h3>
          <Field label="Nom du produit" error={errors.name} className="sm:col-span-2">
            {(ids) => <TextInput {...ids} value={draft.name} maxLength={100} onChange={(e) => set('name', e.target.value)} placeholder="Ex. Crevettes séchées" />}
          </Field>
          <Field label="Rayon" error={errors.category_id}>
            {(ids) => (
              <Select {...ids} value={draft.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">Choisir un rayon</option>
                {sortedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {formatCategoryName(c.name)}
                    {c.is_active === false ? ' (masqué)' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Unité de vente" error={errors.unit} hint="Le prix s’affiche « par » cette unité : 1 500 FCFA / kg.">
            {(ids) => (
              <>
                <TextInput {...ids} list="unit-options" value={draft.unit} maxLength={20} onChange={(e) => set('unit', e.target.value)} />
                <datalist id="unit-options">
                  {UNITS.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label="Description" optional error={errors.description} hint={`${draft.description.length}/1000`} className="sm:col-span-2">
            {(ids) => (
              <TextArea
                {...ids}
                rows={4}
                maxLength={1000}
                value={draft.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Origine, goût, conseils d’utilisation…"
              />
            )}
          </Field>
        </section>

        {/* Prix et stock */}
        <section aria-labelledby="price-title" className="grid gap-5 sm:grid-cols-3">
          <h3 id="price-title" className="font-semibold text-gray-900 sm:col-span-3">
            Prix et stock
          </h3>
          <Field label="Prix de vente (FCFA)" error={errors.price}>
            {(ids) => <TextInput {...ids} inputMode="decimal" value={draft.price} onChange={(e) => set('price', e.target.value)} placeholder="1500" />}
          </Field>
          <Field
            label="Prix barré (FCFA)"
            optional
            error={errors.original_price}
            hint={discount ? `Affiché « −${Math.round(discount)} % » en boutique.` : 'Ancien prix, pour afficher une promotion.'}
          >
            {(ids) => <TextInput {...ids} inputMode="decimal" value={draft.original_price} onChange={(e) => set('original_price', e.target.value)} placeholder="1800" />}
          </Field>
          <Field label="Stock" error={errors.stock} hint={draft.stock === '0' ? 'Affiché « Épuisé ».' : undefined}>
            {(ids) => <TextInput {...ids} inputMode="numeric" value={draft.stock} onChange={(e) => set('stock', e.target.value.replace(/[^\d]/g, ''))} placeholder="20" />}
          </Field>
          {price !== undefined && price > 0 && (
            <p className="text-sm text-gray-600 sm:col-span-3">
              Aperçu : <span className="font-semibold text-gray-900">{formatPrice(price)}</span> / {draft.unit || 'unité'}
              {discount ? (
                <>
                  {' '}
                  <span className="text-gray-400 line-through">{formatPrice(original!)}</span>{' '}
                  <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">−{Math.round(discount)} %</span>
                </>
              ) : null}
            </p>
          )}
        </section>

        {/* Visibilité */}
        <section aria-labelledby="visibility-title" className="space-y-3">
          <h3 id="visibility-title" className="font-semibold text-gray-900">
            Visibilité
          </h3>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-900">En vente sur la boutique</p>
              <p className="text-xs text-gray-500">Désactivé, le produit est masqué mais conservé.</p>
            </div>
            <Switch checked={draft.is_active} onChange={(v) => set('is_active', v)} label="En vente sur la boutique" />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-900">Mettre en avant</p>
              <p className="text-xs text-gray-500">Apparaît dans « Notre sélection » sur l’accueil.</p>
            </div>
            <Switch checked={draft.is_featured} onChange={(v) => set('is_featured', v)} label="Mettre en avant sur l’accueil" />
          </div>
        </section>

        {/* Options */}
        <section aria-labelledby="options-title" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 id="options-title" className="font-semibold text-gray-900">
                Options au choix du client
              </h3>
              <p className="text-xs text-gray-500">Poids, tailles ou couleurs proposés sur la fiche produit.</p>
            </div>
            <Switch checked={draft.hasVariants} onChange={(v) => set('hasVariants', v)} label="Proposer des options" />
          </div>
          {draft.hasVariants && (
            <div className="space-y-4 rounded-2xl bg-gray-50 p-4">
              <OptionPicker label="Poids" options={WEIGHT_OPTIONS} selected={draft.weights} onChange={(v) => set('weights', v)} />
              <OptionPicker label="Tailles" options={SIZE_OPTIONS} selected={draft.sizes} onChange={(v) => set('sizes', v)} />
              <OptionPicker label="Couleurs" options={COLOR_OPTIONS} selected={draft.colors} onChange={(v) => set('colors', v)} />
            </div>
          )}
        </section>
      </form>
    </AdminModal>
  );
}
