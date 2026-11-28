// Réglages admin réellement utilisés par la boutique.

export const DEFAULT_MAINTENANCE_MESSAGE = 'Le site est actuellement en mode maintenance. Nous revenons très bientôt.';

/** Moyens de paiement gérés par le backend : PayTech (Orange Money, Wave) et retrait en boutique. */
export type PaymentToggles = {
  orangeMoneyEnabled: boolean;
  waveEnabled: boolean;
  cashEnabled: boolean;
};

export const DEFAULT_PAYMENT_TOGGLES: PaymentToggles = {
  orangeMoneyEnabled: true,
  waveEnabled: true,
  cashEnabled: true,
};

export const PAYMENT_METHOD_TOGGLES: Array<{ key: keyof PaymentToggles; label: string; description: string; image?: string }> = [
  { key: 'orangeMoneyEnabled', label: 'Orange Money', description: 'Paiement en ligne via PayTech, pour la livraison à domicile', image: '/images/om.png' },
  { key: 'waveEnabled', label: 'Wave', description: 'Paiement en ligne via PayTech, pour la livraison à domicile', image: '/images/wave.png' },
  { key: 'cashEnabled', label: 'Retrait en boutique', description: 'Le client commande en ligne et paie sur place à Guédiawaye' },
];

export const pickPaymentToggles = (value: Record<string, unknown>): PaymentToggles => {
  const result = { ...DEFAULT_PAYMENT_TOGGLES };
  for (const key of Object.keys(result) as Array<keyof PaymentToggles>) {
    if (typeof value?.[key] === 'boolean') result[key] = value[key] as boolean;
  }
  return result;
};

/** Mêmes règles que l'API (validators/authValidators.ts) ; renvoie le premier problème trouvé. */
export function validateNewPassword(password: string): string | null {
  if (password.length < 8) return '8 caractères minimum.';
  if (!/[A-Z]/.test(password)) return 'Ajoutez au moins une majuscule.';
  if (!/[a-z]/.test(password)) return 'Ajoutez au moins une minuscule.';
  if (!/[0-9]/.test(password)) return 'Ajoutez au moins un chiffre.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Ajoutez au moins un caractère spécial.';
  return null;
}
