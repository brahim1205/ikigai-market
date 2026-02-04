import { QueryClient } from '@tanstack/react-query';

// Configuration du client React Query
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Temps avant que la données soit considérée comme "stale" (périmée)
      staleTime: 5 * 60 * 1000, // 5 minutes
      
      // Temps de retention en cache (gcTime) - anciennement cacheTime
      gcTime: 30 * 60 * 1000, // 30 minutes
      
      // Nombre de tentatives en cas d'erreur
      retry: (failureCount, error) => {
        // Ne pas réessayer pour les erreurs 4xx
        if (error instanceof Error && error.message.includes('4')) {
          return false;
        }
        return failureCount < 3;
      },
      
      // Activer le refetch en arrière-plan
      refetchOnWindowFocus: false,
      
      // Ne pas refetcher automatiquement
      refetchOnMount: false,
      refetchOnReconnect: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Types pour les clés de cache
export type QueryFilters = Record<string, unknown> | undefined;

// Clés de cache pour l'application
export const queryKeys = {
  // Produits
  products: (filters?: QueryFilters) => ['products', filters] as const,
  product: (id: number) => ['product', id] as const,
  
  // Catégories
  categories: (filters?: QueryFilters) => ['categories', filters] as const,
  category: (id: number) => ['category', id] as const,
  
  // Panier
  cart: ['cart'] as const,
  
  // Wishlist
  wishlist: ['wishlist'] as const,
  
  // Commandes
  orders: (filters?: QueryFilters) => ['orders', filters] as const,
  order: (id: number) => ['order', id] as const,
  
  // Promo codes
  promoCodes: ['promoCodes'] as const,
  
  // Utilisateur
  user: ['user'] as const,
  
  // Admin
  adminStats: ['admin', 'stats'] as const,
  adminCustomers: (filters?: QueryFilters) => ['admin', 'customers', filters] as const,
  adminSales: (filters?: QueryFilters) => ['admin', 'sales', filters] as const,
};
