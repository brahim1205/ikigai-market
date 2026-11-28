/**
 * Valide les articles relus depuis le localStorage (panier, favoris).
 * Une donnée corrompue ou d'un ancien format est ignorée au lieu de faire planter l'application.
 */
export function sanitizePersistedItems<T extends { product_id: number }>(
  persisted: unknown,
  extraCheck: (item: T) => boolean = () => true
): T[] {
  const items = (persisted as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is T =>
      !!item &&
      typeof item === 'object' &&
      Number.isFinite(Number((item as T).product_id)) &&
      typeof (item as { product_name?: unknown }).product_name === 'string' &&
      extraCheck(item as T)
  );
}
