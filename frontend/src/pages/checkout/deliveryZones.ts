/**
 * Zones de livraison. Les clés doivent correspondre à DELIVERY_PRICING côté backend
 * (src/core/config/constants.ts), qui fait foi pour le montant réellement facturé.
 */
export const DELIVERY_ZONES = [
  { value: 'guediawaye', label: 'Guediawaye', fee: 1000 },
  { value: 'parcelle', label: 'Parcelle', fee: 1500 },
  { value: 'pikine', label: 'Pikine', fee: 1500 },
  { value: 'apixe', label: 'Apixe', fee: 1500 },
  { value: 'keur massar', label: 'Keur Massar', fee: 2000 },
  { value: 'sacré cœur', label: 'Sacré Cœur', fee: 2000 },
  { value: 'mariste', label: 'Mariste', fee: 2500 },
  { value: 'diamaguene', label: 'Diamaguene', fee: 2500 },
  { value: 'petit mbao', label: 'Petit Mbao', fee: 2500 },
  { value: 'sicap mbao', label: 'Sicap Mbao', fee: 3000 },
  { value: 'centre ville', label: 'Centre Ville', fee: 3000 },
  { value: 'rufisque', label: 'Rufisque', fee: 3000 },
  { value: 'diamniadio', label: 'Diamniadio', fee: 3500 },
  { value: 'autre', label: 'Autre zone', fee: 3000 },
] as const;

export const DEFAULT_DELIVERY_FEE = 3000;
export const MINIMUM_ORDER_AMOUNT = 500;

export const getDeliveryFee = (zone: string): number =>
  DELIVERY_ZONES.find((z) => z.value === zone.toLowerCase())?.fee ?? DEFAULT_DELIVERY_FEE;

export const getZoneLabel = (zone: string): string =>
  DELIVERY_ZONES.find((z) => z.value === zone)?.label ?? zone;

/** Méthodes de paiement en ligne (PayTech) proposées pour la livraison à domicile. */
export interface PaymentMethodOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  image?: string;
}

export const ONLINE_PAYMENT_IDS = ['orange_money', 'wave'];

export const FALLBACK_PAYMENT_METHODS: PaymentMethodOption[] = [
  { id: 'orange_money', name: 'Orange Money', description: 'Paiement mobile sécurisé', icon: 'ri-mobile-line', image: '/images/om.png' },
  { id: 'wave', name: 'Wave', description: 'Paiement mobile instantané', icon: 'ri-pay-fill', image: '/images/wave.png' },
];
