// Modèle du formulaire produit de l'admin : valeurs saisies, photos, contrôles et calculs.
import { parseVariantOptions, type Product } from './types';

export const MAX_PRODUCT_IMAGES = 4;
/** Limite de l'API pour l'ajout d'une photo à un produit existant. */
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export interface ProductDraft {
  name: string;
  description: string;
  price: string;
  original_price: string;
  category_id: string;
  unit: string;
  stock: string;
  is_active: boolean;
  is_featured: boolean;
  hasVariants: boolean;
  colors: string[];
  sizes: string[];
  weights: string[];
}

export type GalleryItem =
  | { kind: 'existing'; id: number; path: string }
  | { kind: 'new'; key: string; file: File; preview: string };

export const EMPTY_DRAFT: ProductDraft = {
  name: '',
  description: '',
  price: '',
  original_price: '',
  category_id: '',
  unit: 'kg',
  stock: '',
  is_active: true,
  is_featured: false,
  hasVariants: false,
  colors: [],
  sizes: [],
  weights: [],
};

/** « 1 500 », « 1500,5 » ou « 1.500,5 » → nombre ; vide ou invalide → undefined. */
export function parseAmount(value: string): number | undefined {
  const cleaned = value.replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

/** Remise affichée, déduite du prix barré : jamais saisie à la main pour éviter les incohérences. */
export function computeDiscount(price?: number, original?: number): number | null {
  if (!price || !original || original <= price) return null;
  return Math.round((1 - price / original) * 10000) / 100;
}

export function draftFromProduct(product: Product): ProductDraft {
  const colors = parseVariantOptions(product.colors);
  const sizes = parseVariantOptions(product.sizes);
  const weights = parseVariantOptions(product.weights);
  const price = Number(product.price);
  const original = product.original_price ? Number(product.original_price) : 0;
  return {
    name: product.name,
    description: product.description ?? '',
    price: String(price),
    // Un ancien « prix barré » inférieur au prix n'a pas de sens : on ne le reprend pas
    original_price: original > price ? String(original) : '',
    category_id: product.category_id ? String(product.category_id) : '',
    unit: product.unit || 'kg',
    stock: String(product.stock ?? 0),
    is_active: product.is_active,
    is_featured: !!product.is_featured,
    hasVariants: colors.length + sizes.length + weights.length > 0 || !!product.variants?.length,
    colors,
    sizes,
    weights,
  };
}

export type DraftErrors = Partial<Record<keyof ProductDraft | 'images', string>>;

export function validateDraft(draft: ProductDraft, gallery: GalleryItem[]): DraftErrors {
  const errors: DraftErrors = {};
  const price = parseAmount(draft.price);
  const original = parseAmount(draft.original_price);
  const stock = parseAmount(draft.stock);

  if (!draft.name.trim()) errors.name = 'Donnez un nom au produit.';
  else if (draft.name.trim().length > 100) errors.name = '100 caractères maximum.';
  if (draft.description.length > 1000) errors.description = '1 000 caractères maximum.';
  if (price === undefined || price <= 0) errors.price = 'Indiquez un prix supérieur à 0.';
  else if (price > 999999.99) errors.price = 'Prix trop élevé.';
  if (draft.original_price.trim()) {
    if (original === undefined || original <= 0) errors.original_price = 'Montant invalide.';
    else if (price !== undefined && original <= price) errors.original_price = 'Le prix barré doit être supérieur au prix de vente.';
  }
  if (!draft.category_id) errors.category_id = 'Choisissez un rayon.';
  if (!draft.unit.trim()) errors.unit = 'Indiquez l’unité de vente.';
  else if (draft.unit.trim().length > 20) errors.unit = '20 caractères maximum.';
  if (stock === undefined || !Number.isInteger(stock) || stock < 0) errors.stock = 'Nombre entier, 0 ou plus.';
  if (gallery.length === 0) errors.images = 'Ajoutez au moins une photo.';
  return errors;
}

export function validateProductImage(file: File): string | null {
  if (!PRODUCT_IMAGE_TYPES.includes(file.type)) return `${file.name} : format non accepté (JPG, PNG, WebP ou GIF).`;
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) return `${file.name} : 5 Mo maximum.`;
  return null;
}

/** Champs envoyés à l'API (création comme modification). */
export function draftToPayload(draft: ProductDraft) {
  const price = parseAmount(draft.price)!;
  const original = parseAmount(draft.original_price);
  const variants = draft.hasVariants;
  return {
    name: draft.name.trim(),
    description: draft.description.trim() || undefined,
    price,
    original_price: original && original > price ? original : null,
    discount: computeDiscount(price, original),
    category_id: Number(draft.category_id),
    unit: draft.unit.trim(),
    stock: parseAmount(draft.stock)!,
    is_active: draft.is_active,
    is_featured: draft.is_featured,
    has_variants: variants,
    colors: variants && draft.colors.length ? JSON.stringify(draft.colors) : null,
    sizes: variants && draft.sizes.length ? JSON.stringify(draft.sizes) : null,
    weights: variants && draft.weights.length ? JSON.stringify(draft.weights) : null,
  };
}
