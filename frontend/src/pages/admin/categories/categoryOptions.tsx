// Données et utilitaires du formulaire de rayon (catégorie).

/** Valeurs envoyées à la création : l'API exige une icône et une couleur, que le site n'affiche plus. */
export const DEFAULT_ICON = 'Panier';
export const DEFAULT_COLOR = 'from-orange-500 to-orange-600';

/** Taille maximale acceptée par l'API pour l'image d'un rayon. */
export const MAX_CATEGORY_IMAGE_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** « Fruits & Légumes » → « fruits-legumes » */
export const generateSlug = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export interface CategoryFormData {
  name: string;
  slug: string;
  description: string;
  display_order: string;
  is_active: boolean;
}

export const EMPTY_CATEGORY_FORM: CategoryFormData = {
  name: '',
  slug: '',
  description: '',
  display_order: '0',
  is_active: true,
};

/** Contrôles du formulaire, renvoie un message par champ en erreur. */
export function validateCategoryForm(form: CategoryFormData): Partial<Record<keyof CategoryFormData, string>> {
  const errors: Partial<Record<keyof CategoryFormData, string>> = {};
  if (!form.name.trim()) errors.name = 'Donnez un nom au rayon.';
  else if (form.name.trim().length > 100) errors.name = '100 caractères maximum.';
  if (!form.slug) errors.slug = 'L’identifiant est requis.';
  else if (!/^[a-z0-9-]+$/.test(form.slug)) errors.slug = 'Lettres minuscules, chiffres et tirets uniquement.';
  if (form.description.length > 500) errors.description = '500 caractères maximum.';
  const order = Number(form.display_order);
  if (!Number.isInteger(order) || order < 0) errors.display_order = 'Nombre entier positif ou zéro.';
  return errors;
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Format accepté : JPG, PNG, WebP ou GIF.';
  if (file.size > MAX_CATEGORY_IMAGE_BYTES) return 'Image trop lourde : 2 Mo maximum.';
  return null;
}
