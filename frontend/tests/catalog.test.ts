import { describe, expect, it } from 'vitest';
import { summarizeBulkResult } from '../src/pages/admin/catalog/bulkResult';
import { DEFAULT_FILTERS, filterAndSortProducts, parseVariantOptions, type Product } from '../src/pages/admin/catalog/types';
import { getDeliveryFee } from '../src/pages/checkout/deliveryZones';

const labels = { action: 'Activation', done: 'activé(s)', could: 'être activés' };

describe('summarizeBulkResult', () => {
  it('signale un succès complet', () => {
    const r = summarizeBulkResult(
      { success_count: 2, error_count: 0, results: [{ product_id: 1, success: true }, { product_id: 2, success: true }] },
      labels
    );
    expect(r.ok).toBe(true);
    expect(r.successfulIds).toEqual([1, 2]);
    expect(r.message).toContain('2 produit(s) activé(s)');
  });

  it('signale un succès partiel avec le détail des erreurs', () => {
    const r = summarizeBulkResult(
      {
        success_count: 1,
        error_count: 1,
        results: [{ product_id: 1, success: true }, { product_id: 2, success: false, error: 'introuvable' }],
      },
      labels
    );
    expect(r.ok).toBe(false);
    expect(r.title).toBe('Activation partielle');
    expect(r.message).toContain('Produit 2: introuvable');
    expect(r.successfulIds).toEqual([1]);
  });
});

const product = (over: Partial<Product>): Product => ({
  id: 1, name: 'Riz', price: 1000, image: '', category: '', unit: 'kg', stock: 5, is_active: true,
  created_at: '2026-01-01', ...over,
});

describe('filterAndSortProducts', () => {
  const products = [
    product({ id: 1, name: 'Riz', price: 1000, stock: 0 }),
    product({ id: 2, name: 'Huile', price: 3000, stock: 4, is_active: false }),
    product({ id: 3, name: 'Sucre', price: 500, stock: 50 }),
  ];

  it('filtre par stock et statut', () => {
    expect(filterAndSortProducts(products, [], { ...DEFAULT_FILTERS, stockFilter: 'Rupture' }).map((p) => p.id)).toEqual([1]);
    expect(filterAndSortProducts(products, [], { ...DEFAULT_FILTERS, statusFilter: 'Inactif' }).map((p) => p.id)).toEqual([2]);
  });

  it('trie par prix croissant', () => {
    const ids = filterAndSortProducts(products, [], { ...DEFAULT_FILTERS, sortBy: 'price', sortOrder: 'asc' }).map((p) => p.id);
    expect(ids).toEqual([3, 1, 2]);
  });
});

describe('parseVariantOptions', () => {
  it('accepte tableau, JSON et valeurs invalides', () => {
    expect(parseVariantOptions(['S'])).toEqual(['S']);
    expect(parseVariantOptions('["M","L"]')).toEqual(['M', 'L']);
    expect(parseVariantOptions('pas du json')).toEqual([]);
    expect(parseVariantOptions(null)).toEqual([]);
  });
});

describe('getDeliveryFee', () => {
  it('reprend les tarifs du backend et le tarif par défaut', () => {
    expect(getDeliveryFee('guediawaye')).toBe(1000);
    expect(getDeliveryFee('Diamniadio')).toBe(3500);
    expect(getDeliveryFee('inconnue')).toBe(3000);
  });
});

import { buildLast7Days, toCategorySlices } from '../src/pages/admin/dashboard/dashboardData';

describe('buildLast7Days', () => {
  it('utilise les vraies ventes et complète les jours vides à 0', () => {
    const today = new Date('2026-11-27T12:00:00Z');
    const series = buildLast7Days(
      [
        { date: '2026-11-27', revenue: 12000.4, orders: 2 },
        { date: '2026-11-21', revenue: 5000, orders: 1 },
        { date: '2026-11-01', revenue: 99999, orders: 9 }, // hors fenêtre
      ],
      today
    );
    expect(series).toHaveLength(7);
    expect(series.map((p) => p.sales)).toEqual([5000, 0, 0, 0, 0, 0, 12000]);
  });
});

describe('toCategorySlices', () => {
  it('ignore les catégories vides', () => {
    expect(toCategorySlices([{ name: 'Riz', product_count: '3' }, { name: 'Vide', product_count: 0 }])).toEqual([
      { name: 'Riz', value: 3 },
    ]);
  });
});

import { sanitizePersistedItems } from '../src/store/persistGuards';

describe('sanitizePersistedItems', () => {
  it('ignore les données sauvegardées corrompues', () => {
    expect(sanitizePersistedItems({ items: 'x' })).toEqual([]);
    expect(sanitizePersistedItems(null)).toEqual([]);
    expect(
      sanitizePersistedItems<{ product_id: number; product_name: string; quantity: number }>(
        { items: [{ product_id: 1, product_name: 'Riz', quantity: 2 }, { product_id: 'abc' }, null] },
        (i) => i.quantity > 0
      )
    ).toEqual([{ product_id: 1, product_name: 'Riz', quantity: 2 }]);
  });
});
