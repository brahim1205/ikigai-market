import { describe, expect, it } from 'vitest';
import {
  EMPTY_DRAFT,
  computeDiscount,
  draftFromProduct,
  draftToPayload,
  parseAmount,
  validateDraft,
  type GalleryItem,
} from '../src/pages/admin/catalog/productForm';
import { generateSlug, validateCategoryForm, EMPTY_CATEGORY_FORM } from '../src/pages/admin/categories/categoryOptions';

const photo: GalleryItem = { kind: 'existing', id: 1, path: 'a.png' };
const valid = { ...EMPTY_DRAFT, name: 'Thym', price: '1500', category_id: '21', unit: 'kg', stock: '10' };

describe('formulaire produit', () => {
  it('lit les montants saisis à la française', () => {
    expect(parseAmount('1 500')).toBe(1500);
    expect(parseAmount('1500,5')).toBe(1500.5);
    expect(parseAmount('1.500')).toBe(1500);
    expect(parseAmount('')).toBeUndefined();
    expect(parseAmount('abc')).toBeUndefined();
  });

  it('calcule la remise à partir du prix barré uniquement', () => {
    expect(computeDiscount(1500, 1650)).toBe(9.09);
    expect(computeDiscount(1300, 1200)).toBeNull();
    expect(computeDiscount(1300, undefined)).toBeNull();
  });

  it('refuse un prix barré inférieur au prix, un stock négatif et l’absence de photo ou de rayon', () => {
    const errors = validateDraft({ ...valid, original_price: '1200', stock: '-1', category_id: '' }, []);
    expect(Object.keys(errors).sort()).toEqual(['category_id', 'images', 'original_price', 'stock']);
  });

  it('accepte un produit complet', () => {
    expect(validateDraft(valid, [photo])).toEqual({});
  });

  it('envoie une remise cohérente et des options vides si désactivées', () => {
    const payload = draftToPayload({ ...valid, original_price: '1650', hasVariants: false, weights: ['1kg'] });
    expect(payload).toMatchObject({ price: 1500, original_price: 1650, discount: 9.09, category_id: 21, stock: 10, weights: null });
  });

  it('ne reprend pas un ancien prix barré incohérent à la modification', () => {
    const draft = draftFromProduct({
      id: 27, name: 'Oignon', price: 1300, original_price: 1200, discount: 7.69, image: '', category: '', category_id: 19,
      unit: 'kg', stock: 50, is_active: true, created_at: '', weights: '["1kg"]',
    });
    expect(draft.original_price).toBe('');
    expect(draft.hasVariants).toBe(true);
    expect(draft.weights).toEqual(['1kg']);
  });
});

describe('formulaire rayon', () => {
  it('crée un identifiant propre à partir du nom', () => {
    expect(generateSlug('Fruits & Légumes')).toBe('fruits-legumes');
    expect(generateSlug('  Épices du Sénégal ')).toBe('epices-du-senegal');
  });

  it('exige un nom, un identifiant valide et un ordre positif', () => {
    const errors = validateCategoryForm({ ...EMPTY_CATEGORY_FORM, slug: 'Mauvais Slug', display_order: '-2' });
    expect(Object.keys(errors).sort()).toEqual(['display_order', 'name', 'slug']);
  });
});
