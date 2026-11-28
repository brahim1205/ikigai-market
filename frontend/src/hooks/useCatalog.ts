import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/apiClient';
import type { PublicProduct } from '../lib/product';

export interface PublicCategory {
  id: number;
  name: string;
  slug?: string;
  product_count?: number;
  display_order?: number;
  image?: string | null;
}

interface ListResponse<T> {
  data: T[];
}

const FIVE_MINUTES = 5 * 60 * 1000;

/**
 * Catalogue public complet (l'API plafonne à 100 produits par page, ce qui couvre le catalogue actuel).
 * Partagé par toutes les sections de l'accueil et le catalogue : une seule requête, mise en cache.
 */
export function usePublicProducts() {
  return useQuery({
    queryKey: ['public', 'products'],
    queryFn: async () => {
      const res = await apiRequest<ListResponse<PublicProduct>>('/products/public?limit=100', { skipAuth: true });
      return (res.data ?? []).filter((p) => p.is_active !== false);
    },
    staleTime: FIVE_MINUTES,
  });
}

export function usePublicCategories() {
  return useQuery({
    queryKey: ['public', 'categories'],
    queryFn: async () => {
      const res = await apiRequest<ListResponse<PublicCategory>>('/categories/public?limit=100&is_active=true', {
        skipAuth: true,
      });
      return (res.data ?? []).sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
    },
    staleTime: FIVE_MINUTES,
  });
}
