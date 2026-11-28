// Fonctions communes d'affichage d'un produit du catalogue public.
// L'API renvoie les montants sous forme de chaînes et la catégorie sous forme d'objet :
// tout passe par ici pour que les cartes, la fiche produit et le panier affichent la même chose.

export interface PublicProduct {
  id: number;
  name: string;
  description?: string | null;
  price: number | string;
  original_price?: number | string | null;
  discount?: number | string | null;
  image?: string | null;
  category?: { id: number; name: string } | string | null;
  category_id?: number;
  unit: string;
  stock: number;
  is_active?: boolean;
  is_featured?: boolean;
  created_at?: string;
  product_images?: { path: string; is_main?: boolean }[];
}

const toNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : 0;
};

export const productPrice = (p: PublicProduct): number => toNumber(p.price);

/** Ancien prix, seulement s'il est réellement supérieur au prix actuel. */
export const productOriginalPrice = (p: PublicProduct): number | null => {
  const original = toNumber(p.original_price);
  return original > productPrice(p) ? original : null;
};

/**
 * Remise en pourcentage entier (jamais « -9,09 % »), calculée uniquement à partir d'un vrai
 * prix barré : une remise saisie sans ancien prix supérieur n'est pas affichée.
 */
export const productDiscount = (p: PublicProduct): number | null => {
  const original = productOriginalPrice(p);
  if (!original) return null;
  const pct = Math.round((1 - productPrice(p) / original) * 100);
  return pct > 0 ? pct : null;
};

export const productImage = (p: PublicProduct): string | null =>
  p.image || p.product_images?.find((i) => i.is_main)?.path || p.product_images?.[0]?.path || null;

/**
 * Image Cloudinary redimensionnée au format et à la qualité adaptés au navigateur
 * (les originaux font souvent plus de 1 Mo). Les autres URL sont renvoyées telles quelles.
 */
export const sizedImage = (url: string | null | undefined, width: number): string | undefined => {
  if (!url) return undefined;
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
};

/** Nom de catégorie lisible : « I-CASAMANCE » devient « Casamance ». */
export const categoryLabel = (p: PublicProduct): string => {
  const raw = typeof p.category === 'string' ? p.category : p.category?.name ?? '';
  return formatCategoryName(raw);
};

export const formatCategoryName = (raw: string): string => {
  const name = raw.replace(/^I-/i, '').trim();
  if (!name) return '';
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
};

export const isInStock = (p: PublicProduct): boolean => toNumber(p.stock) > 0;

/** Un produit est « nouveau » pendant 30 jours après sa mise en ligne. */
export const isNew = (p: PublicProduct, now = Date.now()): boolean =>
  !!p.created_at && now - new Date(p.created_at).getTime() < 30 * 24 * 3600 * 1000;

export const formatPrice = (value: number): string =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(value))} FCFA`;

/** Données attendues par les stores panier et favoris. */
export const toStoreItem = (p: PublicProduct) => ({
  product_id: p.id,
  product_name: p.name,
  product_price: productPrice(p),
  product_image: productImage(p) ?? '',
  product_category: categoryLabel(p),
  product_unit: p.unit,
});
