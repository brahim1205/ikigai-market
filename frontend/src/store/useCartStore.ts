import { sanitizePersistedItems } from './persistGuards';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { usePromoStore } from './usePromoStore';

/**
 * Représente un article dans le panier
 */
export interface CartItem {
  /** ID unique de l'article en base (optionnel pour les nouveaux articles) */
  id?: string;
  /** ID du produit */
  product_id: number;
  /** Nom du produit */
  product_name: string;
  /** Prix unitaire du produit */
  product_price: number;
  /** URL de l'image du produit */
  product_image: string;
  /** Catégorie du produit */
  product_category: string;
  /** Unité de mesure du produit (kg, pièce, L, etc.) */
  product_unit: string;
  /** Quantité commandée */
  quantity: number;
  /** Prix original avant remise (optionnel) */
  original_price?: number;
  /** Pourcentage de remise (optionnel) */
  discount?: number;
  /** Variante sélectionnée */
  variant_color?: string;
  variant_size?: string;
  variant_weight?: string;
  /** ID de la variante (si applicable) */
  variant_id?: number;
}

/**
 * Interface définissant l'état du panier
 * Gère les articles, le chargement et les opérations CRUD
 */
interface CartState {
  /** Liste des articles dans le panier */
  items: CartItem[];
  /** Indicateur de chargement pour les opérations async */
  isLoading: boolean;
  /** Message de feedback pour les actions utilisateur */
  feedbackMessage: string | null;
  /** Timestamp du dernier ajout pour rate limiting */
  lastAddTime: number;
  /** Ajoute un produit au panier */
  addItem: (product: Omit<CartItem, 'id' | 'quantity'>, quantity?: number) => Promise<void>;
  /** Met à jour la quantité d'un article */
  updateQuantity: (productId: number, quantity: number) => Promise<void>;
  /** Supprime un article du panier */
  removeItem: (productId: number) => Promise<void>;
  /** Vide complètement le panier */
  clearCart: () => Promise<void>;
  /** Calcule le nombre total d'articles */
  getTotalItems: () => number;
  /** Calcule le prix total du panier */
  getTotalPrice: () => number;
  /** Calcule le sous-total du panier (avant remise) */
  getSubtotal: () => number;
  /** Synchronise le panier avec la base de données */
  syncCart: () => Promise<void>;
  /** Efface le message de feedback */
  clearFeedback: () => void;
}

/**
 * Store Zustand pour la gestion du panier d'achat
 * Utilise la persistance pour maintenir le panier entre les sessions
 * Synchronise automatiquement avec Supabase pour les utilisateurs connectés
 */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      feedbackMessage: null,
      lastAddTime: 0,

      /**
       * Calcule le nombre total d'articles dans le panier
       * @returns Nombre total d'articles
       */
      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      /**
       * Calcule le prix total du panier
        * @returns Prix total en CFA
        */
       getTotalPrice: () => {
         const subtotal = get().items.reduce(
           (sum, item) => sum + item.product_price * item.quantity,
           0
         );

         // Appliquer la remise du code promo si présent
         const { appliedPromo } = usePromoStore.getState();
         if (appliedPromo) {
           const discount = appliedPromo.discount_type === 'percentage'
             ? (subtotal * appliedPromo.discount_value) / 100
             : appliedPromo.discount_value;
           return Math.max(0, subtotal - discount);
         }

         return subtotal;
       },

       /**
        * Calcule le sous-total du panier (avant remise)
        * @returns Sous-total en CFA
        */
       getSubtotal: () => {
         return get().items.reduce(
           (sum, item) => sum + item.product_price * item.quantity,
           0
         );
       },

      /**
       * Ajoute un produit au panier ou augmente sa quantité si déjà présent
        * @param product - Informations du produit à ajouter
        * @param quantity - Quantité à ajouter (défaut: 1)
        */
       addItem: async (product, quantity = 1) => {
         const now = Date.now();
         const lastAddTime = get().lastAddTime;
         const timeSinceLastAdd = now - lastAddTime;

         // Rate limiting: allow only one add per 500ms to prevent spam
         if (timeSinceLastAdd < 500) {
           set({
             feedbackMessage: 'Veuillez patienter avant d\'ajouter un autre article.',
             lastAddTime: now
           });
           // Clear feedback after 2 seconds
           setTimeout(() => get().clearFeedback(), 2000);
           return;
         }

         const { user } = useAuthStore.getState();
         const currentItems = get().items;
         const existingItem = currentItems.find(
           (item) => item.product_id === product.product_id
         );

         let newItems: CartItem[];
         const previousItems = [...currentItems]; // Store previous state for rollback

         if (existingItem) {
           newItems = currentItems.map((item) =>
             item.product_id === product.product_id
               ? { ...item, quantity: item.quantity + quantity }
               : item
           );
         } else {
           newItems = [...currentItems, { ...product, quantity, product_price: Number(product.product_price) }];
         }

         // Optimistic update
         set({ items: newItems, isLoading: true, lastAddTime: now, feedbackMessage: null });

         try {
           // Success feedback
           set({ feedbackMessage: 'Article ajouté au panier !' });
           // Clear feedback after 2 seconds
           setTimeout(() => get().clearFeedback(), 2000);
         } catch (error) {
           // Rollback on error
           set({ items: previousItems });
           console.error('Error adding item to cart:', error);
           set({ feedbackMessage: 'Erreur lors de l\'ajout au panier.' });
           // Clear error feedback after 3 seconds
           setTimeout(() => get().clearFeedback(), 3000);
           throw error; // Re-throw to let caller handle the error
         } finally {
           set({ isLoading: false });
         }
       },

      /**
       * Efface le message de feedback
       */
      clearFeedback: () => {
        set({ feedbackMessage: null });
      },

      /**
       * Met à jour la quantité d'un article spécifique
        * @param productId - ID du produit à modifier
        * @param newQuantity - Nouvelle quantité (doit être >= 1)
        */
       updateQuantity: async (productId, newQuantity) => {
         if (newQuantity < 1) return;

         const currentItems = get().items;
         const previousItems = [...currentItems]; // Store previous state for rollback
         const newItems = currentItems.map((item) =>
           item.product_id === productId ? { ...item, quantity: newQuantity } : item
         );

         // Optimistic update
         set({ items: newItems, isLoading: true });

         try {
           // No backend sync needed
         } catch (error) {
           // Rollback on error
           set({ items: previousItems });
           console.error('Error updating cart quantity:', error);
           throw error; // Re-throw to let caller handle the error
         } finally {
           set({ isLoading: false });
         }
       },

      /**
       * Supprime un article du panier
        * @param productId - ID du produit à supprimer
        */
       removeItem: async (productId) => {
         const currentItems = get().items;
         const previousItems = [...currentItems]; // Store previous state for rollback
         const newItems = currentItems.filter(
           (item) => item.product_id !== productId
         );

         // Optimistic update
         set({ items: newItems, isLoading: true });

         try {
           // No backend sync needed
         } catch (error) {
           // Rollback on error
           set({ items: previousItems });
           console.error('Error removing item from cart:', error);
           throw error; // Re-throw to let caller handle the error
         } finally {
           set({ isLoading: false });
         }
       },

      /**
       * Vide complètement le panier
        * Supprime tous les articles localement et en base de données
        */
       clearCart: async () => {
         // Optimistic update
         set({ items: [], isLoading: true });

         try {
           // No backend sync needed
         } catch (error) {
           console.error('Error clearing cart:', error);
           throw error; // Re-throw to let caller handle the error
         } finally {
           set({ isLoading: false });
         }
       },

      /**
       * Synchronise le panier local (plus de backend)
       */
      syncCart: async () => {
        // No backend sync needed
      },
    }),
    {
      name: 'cart-storage',
      partialize: (state) => ({ items: state.items }),
      // Ignore un panier sauvegardé invalide plutôt que de faire planter toute l'application
      merge: (persisted, current) => ({
        ...current,
        items: sanitizePersistedItems<CartItem>(persisted, (item) => Number(item.quantity) > 0),
      }),
    }
  )
);

// Import useAuthStore here to avoid circular dependency
import { useAuthStore } from './useAuthStore';

