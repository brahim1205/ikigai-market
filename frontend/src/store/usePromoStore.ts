import { create } from 'zustand';

/**
 * Représente un code promo
 */
interface PromoCode {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_amount?: number;
  maximum_discount?: number;
  usage_limit?: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

/**
 * État appliqué d'un code promo
 */
interface AppliedPromo {
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  discount_amount: number;
  minimum_amount?: number;
  maximum_discount?: number;
}

/**
 * Interface définissant l'état du système de codes promo
 */
interface PromoState {
  /** Code promo appliqué actuellement */
  appliedPromo: AppliedPromo | null;
  /** Indicateur de chargement */
  isLoading: boolean;
  /** Erreur de validation */
  error: string | null;
  /** Valide et applique un code promo */
  applyPromoCode: (code: string, subtotal: number) => Promise<void>;
  /** Supprime le code promo appliqué */
  removePromoCode: () => void;
  /** Calcule le montant de la remise */
  calculateDiscount: (subtotal: number) => number;
}

/**
 * Store Zustand pour la gestion des codes promo
 */
export const usePromoStore = create<PromoState>((set, get) => ({
  appliedPromo: null,
  isLoading: false,
  error: null,

  /**
   * Valide et applique un code promo
   * @param code - Code promo à valider
   * @param subtotal - Sous-total du panier
   */
  applyPromoCode: async (code: string, subtotal: number) => {
    set({ isLoading: true, error: null });

    try {
      const upperCode = code.toUpperCase();

      // Codes promo prédéfinis (mock)
      const mockPromos: Record<string, PromoCode> = {
        'WELCOME10': {
          id: '1',
          code: 'WELCOME10',
          discount_type: 'percentage',
          discount_value: 10,
          minimum_amount: 5000,
          maximum_discount: 2000,
          usage_limit: 100,
          used_count: 0,
          valid_from: '2024-01-01T00:00:00Z',
          valid_until: '2024-12-31T23:59:59Z',
          is_active: true
        },
        'SAVE500': {
          id: '2',
          code: 'SAVE500',
          discount_type: 'fixed',
          discount_value: 500,
          minimum_amount: 2000,
          usage_limit: 50,
          used_count: 0,
          valid_from: '2024-01-01T00:00:00Z',
          valid_until: '2024-12-31T23:59:59Z',
          is_active: true
        }
      };

      const promo = mockPromos[upperCode];
      if (!promo) {
        throw new Error('Code promo invalide ou expiré');
      }

      // Vérifier le montant minimum
      if (promo.minimum_amount && subtotal < promo.minimum_amount) {
        throw new Error(`Montant minimum requis: ${promo.minimum_amount} CFA`);
      }

      // Calculer la remise
      let discountAmount = 0;
      if (promo.discount_type === 'percentage') {
        discountAmount = (subtotal * promo.discount_value) / 100;
        if (promo.maximum_discount && discountAmount > promo.maximum_discount) {
          discountAmount = promo.maximum_discount;
        }
      } else {
        discountAmount = promo.discount_value;
      }

      // Appliquer le code promo
      const appliedPromo: AppliedPromo = {
        code: promo.code,
        discount_type: promo.discount_type,
        discount_value: promo.discount_value,
        discount_amount: discountAmount,
        minimum_amount: promo.minimum_amount,
        maximum_discount: promo.maximum_discount,
      };

      set({ appliedPromo, error: null });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur lors de l\'application du code promo';
      set({ error: message, appliedPromo: null });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Supprime le code promo appliqué
   */
  removePromoCode: () => {
    set({ appliedPromo: null, error: null });
  },

  /**
   * Calcule le montant de la remise pour un sous-total donné
   * @param subtotal - Sous-total du panier
   * @returns Montant de la remise
   */
  calculateDiscount: (subtotal: number) => {
    const { appliedPromo } = get();
    if (!appliedPromo) return 0;

    // Recalculer la remise en cas de changement du sous-total
    let discountAmount = 0;
    if (appliedPromo.discount_type === 'percentage') {
      discountAmount = (subtotal * appliedPromo.discount_value) / 100;
      if (appliedPromo.maximum_discount && discountAmount > appliedPromo.maximum_discount) {
        discountAmount = appliedPromo.maximum_discount;
      }
    } else {
      discountAmount = appliedPromo.discount_value;
    }

    return discountAmount;
  },
}));