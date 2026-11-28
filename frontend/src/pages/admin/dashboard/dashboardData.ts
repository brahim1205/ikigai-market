export interface DailySales {
  date: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
}

export interface SalesPoint {
  day: string;
  sales: number;
}

const toKey = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Construit la série des 7 derniers jours à partir des ventes réelles
 * (/analytics/sales), en complétant à 0 les jours sans vente.
 */
export const buildLast7Days = (sales: DailySales[], today: Date = new Date()): SalesPoint[] => {
  const byDay = new Map(sales.map((s) => [s.date, s.revenue]));
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (6 - i));
    const label = date.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' });
    return {
      day: label.charAt(0).toUpperCase() + label.slice(1),
      sales: Math.round(byDay.get(toKey(date)) ?? 0),
    };
  });
};

export interface CategorySlice {
  name: string;
  value: number;
}

export const toCategorySlices = (stats: Array<{ name?: string; product_count?: number | string }>): CategorySlice[] =>
  stats
    .map((cat) => ({ name: cat.name || 'Sans nom', value: Number(cat.product_count) || 0 }))
    .filter((cat) => cat.value > 0);
