import { sanitizePersistedItems } from './persistGuards';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useAuthStore } from './useAuthStore';

/**
 * Représente un article dans la liste de souhaits
 */
interface WishlistItem {
  /** ID du produit */
  product_id: number;
  /** Nom du produit */
  product_name: string;
  /** Prix du produit */
  product_price: number;
  /** URL de l'image du produit */
  product_image: string;
  /** Catégorie du produit */
  product_category: string;
  /** Unité du produit (kg, litre, etc.) */
  product_unit: string;
  /** Date d'ajout à la liste (ISO string) */
  added_at: string;
}

/**
 * Interface définissant l'état de la liste de souhaits
 * Gère les articles favoris et les opérations CRUD
 */
interface WishlistState {
  /** Liste des articles dans la wishlist */
  items: WishlistItem[];
  /** Indicateur de chargement pour les opérations async */
  isLoading: boolean;
  /** Ajoute un produit à la wishlist */
  addItem: (product: Omit<WishlistItem, 'added_at'>) => Promise<void>;
  /** Supprime un produit de la wishlist */
  removeItem: (productId: number) => Promise<void>;
  /** Ajoute ou supprime un produit selon son état actuel */
  toggleItem: (product: Omit<WishlistItem, 'added_at'>) => Promise<void>;
  /** Vide complètement la wishlist */
  clearWishlist: () => Promise<void>;
  /** Vérifie si un produit est dans la wishlist */
  isInWishlist: (productId: number) => boolean;
  /** Retourne le nombre d'articles dans la wishlist */
  getCount: () => number;
  /** Synchronise la wishlist avec la base de données */
  syncWishlist: () => Promise<void>;
}

/**
 * Store Zustand pour la gestion de la liste de souhaits
 * Utilise la persistance pour maintenir la wishlist entre les sessions
 * Synchronise automatiquement avec Supabase pour les utilisateurs connectés
 */
export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      /**
       * Vérifie si un produit est dans la wishlist
       * @param productId - ID du produit à vérifier
       * @returns true si le produit est dans la wishlist
       */
      isInWishlist: (productId) => {
        return get().items.some((item) => item.product_id === productId);
      },

      /**
       * Retourne le nombre d'articles dans la wishlist
       * @returns Nombre d'articles
       */
      getCount: () => {
        return get().items.length;
      },

      /**
       * Ajoute un produit à la wishlist s'il n'y est pas déjà
       * @param product - Informations du produit à ajouter
       */
      addItem: async (product) => {
        set({ isLoading: true });
        try {
          const newItem = {
            ...product,
            added_at: new Date().toISOString(),
          };

          const currentItems = get().items;
          const existingItem = currentItems.find(
            (item) => item.product_id === product.product_id
          );

          if (existingItem) {
            // Already in wishlist
            set({ isLoading: false });
            return;
          }

          const newItems = [...currentItems, newItem];
          set({ items: newItems });

          // No backend sync needed

          // Dispatch event for other components
          window.dispatchEvent(new Event('wishlist-updated'));
        } finally {
          set({ isLoading: false });
        }
      },

      /**
       * Supprime un produit de la wishlist
       * @param productId - ID du produit à supprimer
       */
      removeItem: async (productId) => {
        set({ isLoading: true });
        try {
          const newItems = get().items.filter(
            (item) => item.product_id !== productId
          );
          set({ items: newItems });

          // No backend sync needed

          // Dispatch event for other components
          window.dispatchEvent(new Event('wishlist-updated'));
        } finally {
          set({ isLoading: false });
        }
      },

      /**
       * Ajoute ou supprime un produit selon son état actuel
       * @param product - Informations du produit à basculer
       */
      toggleItem: async (product) => {
        const isInWishlist = get().isInWishlist(product.product_id);
        if (isInWishlist) {
          await get().removeItem(product.product_id);
        } else {
          await get().addItem(product);
        }
      },

      /**
       * Vide complètement la wishlist
       * Supprime tous les articles localement et en base de données
       */
      clearWishlist: async () => {
        set({ isLoading: true });
        try {
          set({ items: [] });

          // No backend sync needed

          window.dispatchEvent(new Event('wishlist-updated'));
        } finally {
          set({ isLoading: false });
        }
      },

      /**
       * Synchronise la wishlist locale avec la base de données Supabase
       * Récupère les articles sauvegardés pour l'utilisateur connecté
       */
      syncWishlist: async () => {
        // No backend sync needed
      },
    }),
    {
      name: 'wishlist-storage',
      partialize: (state) => ({ items: state.items }),
      // Ignore une liste sauvegardée invalide plutôt que de faire planter toute l'application
      merge: (persisted, current) => ({
        ...current,
        items: sanitizePersistedItems<WishlistItem>(persisted),
      }),
    }
  )
);

