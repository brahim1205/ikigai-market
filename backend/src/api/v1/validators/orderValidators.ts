import { z } from 'zod';

// Tarification des livraisons par zone
const DELIVERY_PRICING: Record<string, number> = {
  guediawaye: 1000,
  parcelle: 1500,
  pikine: 1500,
  apixe: 1500,
  'keur massar': 2000,
  'sacré cœur': 2000,
  mariste: 2500,
  diamaguene: 2500,
  'petit mbao': 2500,
  'sicap mbao': 3000,
  'centre ville': 3000,
  rufisque: 3000,
  diamniadio: 3500,
};

// Fonction pour calculer le prix de livraison
function calculateDeliveryPrice(address: string): number {
  if (!address) return 3000; // Prix par défaut

  const normalizedAddress = address.toLowerCase().trim();

  // Chercher une correspondance exacte
  for (const [zone, price] of Object.entries(DELIVERY_PRICING)) {
    if (normalizedAddress.includes(zone)) {
      return price;
    }
  }

  // Si aucune zone trouvée, prix par défaut
  return 3000;
}

// Schéma pour créer une commande
// Note: On utilise .passthrough() pour autoriser les champs supplémentaires comme promo_code
export const createOrderSchema = z
  .object({
    payment_method: z.enum(['orange_money', 'wave', 'cash_on_delivery']).optional(),
    delivery_option: z.boolean().optional().default(false),
    delivery_address: z.string().max(255).optional(),
    // Zone choisie dans la liste (clé de DELIVERY_PRICING) : fait foi pour les frais de livraison
    delivery_zone: z.string().max(50).optional(),
    delivery_notes: z.string().max(500).optional(),
    promo_code: z.string().optional(),
    cart_items: z
      .array(
        z.object({
          product_id: z.union([z.number(), z.string()]).transform(val => Number(val)),
          product_name: z.string().min(1),
          product_price: z.union([z.number(), z.string()]).transform(val => Number(val)),
          quantity: z.union([z.number(), z.string()]).transform(val => Number(val)),
        })
      )
      .min(1, 'Au moins un article est requis'),
  })
  .passthrough()
  .refine(
    (data) => {
      // Si livraison choisie, adresse requise
      if (data.delivery_option) {
        return data.delivery_address && data.delivery_address.trim().length > 0;
      }
      return true;
    },
    {
      message: "L'adresse de livraison est requise pour la livraison à domicile",
      path: ['delivery_address'],
    }
  );

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// Schéma pour mettre à jour le statut de commande
export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

// Schéma pour mettre à jour le statut de paiement
export const updatePaymentStatusSchema = z.object({
  payment_status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded']),
  payment_reference: z.string().optional(),
  transaction_id: z.string().optional(),
});

export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusSchema>;

// Schéma pour les filtres de recherche de commandes
export const orderQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
  payment_status: z
    .enum(['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'])
    .optional(),
  payment_method: z.enum(['orange_money', 'wave', 'cash_on_delivery']).optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  search: z.string().optional(),
});

export type OrderQueryInput = z.infer<typeof orderQuerySchema>;

// Schéma pour les opérations bulk sur les commandes
export const bulkOrderOperationSchema = z.object({
  order_ids: z.array(z.string()).min(1, 'Au moins une commande doit être sélectionnée'),
});

export type BulkOrderOperationInput = z.infer<typeof bulkOrderOperationSchema>;

// Schéma pour mettre à jour les informations de livraison
export const updateDeliverySchema = z.object({
  delivery_latitude: z.number().min(-90).max(90).optional(),
  delivery_longitude: z.number().min(-180).max(180).optional(),
  delivery_address: z.string().max(255).optional(),
  delivery_notes: z.string().max(500).optional(),
});

export type UpdateDeliveryInput = z.infer<typeof updateDeliverySchema>;
