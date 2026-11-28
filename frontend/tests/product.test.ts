import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  formatCategoryName,
  formatPrice,
  isInStock,
  productDiscount,
  productImage,
  productOriginalPrice,
  sizedImage,
  toStoreItem,
  type PublicProduct,
} from '../src/lib/product';
import { shortOrderId } from '../src/lib/order';

const base: PublicProduct = { id: 1, name: 'Thym', price: '1500', unit: 'kg', stock: 0 };

describe('remises', () => {
  it('arrondit la remise calculée depuis les prix (jamais -9,09 %)', () => {
    expect(productDiscount({ ...base, original_price: '1650' })).toBe(9);
  });

  it('n’affiche pas une remise saisie sans vrai prix barré', () => {
    expect(productDiscount({ ...base, discount: '7.69' })).toBeNull();
    expect(productDiscount({ ...base, original_price: '1200', discount: '7.69' })).toBeNull();
  });

  it('ignore un ancien prix inférieur ou égal au prix actuel', () => {
    expect(productOriginalPrice({ ...base, original_price: '1500' })).toBeNull();
    expect(productDiscount({ ...base, original_price: '1200' })).toBeNull();
  });
});

describe('affichage', () => {
  it('nettoie les noms de rayon saisis en majuscules avec préfixe', () => {
    expect(formatCategoryName('I-CASAMANCE')).toBe('Casamance');
    expect(categoryLabel({ ...base, category: { id: 2, name: 'I-Saloum' } })).toBe('Saloum');
    expect(categoryLabel({ ...base, category: null })).toBe('');
  });

  it('formate les prix en FCFA sans décimales', () => {
    expect(formatPrice(5900).replace(/\s/g, ' ')).toBe('5 900 FCFA');
  });

  it('prend l’image principale à défaut du champ image', () => {
    expect(
      productImage({ ...base, image: null, product_images: [{ path: 'a.png' }, { path: 'b.png', is_main: true }] })
    ).toBe('b.png');
  });

  it('demande à Cloudinary une image redimensionnée, sans toucher aux autres URL', () => {
    expect(sizedImage('https://res.cloudinary.com/x/image/upload/v1/p.png', 480)).toBe(
      'https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_480/v1/p.png'
    );
    expect(sizedImage('/local.png', 480)).toBe('/local.png');
    expect(sizedImage(null, 480)).toBeUndefined();
  });
});

describe('stock et panier', () => {
  it('considère un stock nul ou invalide comme épuisé', () => {
    expect(isInStock(base)).toBe(false);
    expect(isInStock({ ...base, stock: 3 })).toBe(true);
  });

  it('convertit les montants texte de l’API en nombres pour le panier', () => {
    expect(toStoreItem({ ...base, category: { id: 3, name: 'I-CONDIMENTS' } })).toEqual({
      product_id: 1,
      product_name: 'Thym',
      product_price: 1500,
      product_image: '',
      product_category: 'Condiments',
      product_unit: 'kg',
    });
  });
});

describe('numéro de commande', () => {
  it('garde les numéros ORD- et raccourcit les UUID', () => {
    expect(shortOrderId('ORD-MX0ECGIM-L1ZO8')).toBe('ORD-MX0ECGIM-L1ZO8');
    expect(shortOrderId('50345328-b97e-45ad-b491-ecaaa18f6d7b')).toBe('50345328');
  });
});
