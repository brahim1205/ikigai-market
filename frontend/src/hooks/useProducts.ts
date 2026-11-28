import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from 'lib/apiClient';
import { queryKeys } from 'lib/reactQuery';

// Types locaux pour éviter les erreurs d'import
export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  original_price?: number;
  image?: string;
  images?: string[];
  category_id: number;
  category_name?: string;
  is_active: boolean;
  stock: number;
  created_at: string;
  updated_at: string;
  rating?: number;
  reviews_count?: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  category?: number | string;
  search?: string;
  sort?: string;
  min_price?: number;
  max_price?: number;
  [key: string]: unknown;
}

// Types pour les réponses API
interface ProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

interface ProductResponse {
  product: Product;
  related_products?: Product[];
}

// Hook pour récupérer les produits avec caching automatique
export const useProducts = (filters?: ProductFilters) => {
  return useQuery({
    queryKey: queryKeys.products(filters),
    queryFn: async () => {
      const params = new URLSearchParams();
      
      if (filters?.page) params.set('page', filters.page.toString());
      if (filters?.limit) params.set('limit', filters.limit.toString());
      if (filters?.category) params.set('category', filters.category.toString());
      if (filters?.search) params.set('search', filters.search);
      if (filters?.sort) params.set('sort', filters.sort);
      if (filters?.min_price) params.set('min_price', filters.min_price.toString());
      if (filters?.max_price) params.set('max_price', filters.max_price.toString());

      const response = await apiRequest<ProductsResponse>(`/client/products?${params.toString()}`);
      return response;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook pour récupérer un produit par ID
export const useProduct = (id: number) => {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: async () => {
      const response = await apiRequest<ProductResponse>(`/client/products/${id}`);
      return response.product;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes pour les détails produit
  });
};

// Hook pour ajouter au panier avec invalidation automatique du cache
export const useAddToCart = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: number) => {
      return apiRequest('/client/cart/add', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });
    },
    onSuccess: () => {
      // Invalider le cache du panier après ajout
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
};

// Hook pour retirer du panier
export const useRemoveFromCart = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: number) => {
      return apiRequest(`/client/cart/remove/${productId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
};

// Hook pour mettre à jour la quantité
export const useUpdateCartQuantity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: number; quantity: number }) => {
      return apiRequest(`/client/cart/update/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
};

// Hook pour les produits populaires (avec cache plus long)
export const usePopularProducts = (limit = 8) => {
  return useQuery({
    queryKey: ['popularProducts', limit],
    queryFn: async () => {
      const response = await apiRequest<Product[]>(`/client/products/popular?limit=${limit}`);
      return response;
    },
    staleTime: 30 * 60 * 1000, // 30 minutes pour les produits populaires
  });
};

// Hook pour les promotions
export const usePromotions = () => {
  return useQuery({
    queryKey: ['promotions'],
    queryFn: async () => {
      const response = await apiRequest<Product[]>('/client/products/promotions');
      return response;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
};

// Prefetch des produits pour améliorer l'expérience
export const usePrefetchProducts = () => {
  const queryClient = useQueryClient();

  return (filters?: ProductFilters) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.products(filters),
      queryFn: async () => {
        const params = new URLSearchParams();
        if (filters?.page) params.set('page', filters.page.toString());
        if (filters?.limit) params.set('limit', filters.limit.toString());
        if (filters?.category) params.set('category', filters.category.toString());
        
        const response = await apiRequest<ProductsResponse>(`/client/products?${params.toString()}`);
        return response;
      },
    });
  };
};
