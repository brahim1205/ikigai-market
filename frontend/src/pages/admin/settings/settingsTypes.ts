// Types et valeurs par défaut des réglages admin.

export const DEFAULT_PROFILE = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'Sénégal'
};
export type ProfileData = typeof DEFAULT_PROFILE;

export const DEFAULT_STORE_SETTINGS = {
  storeName: 'Ikigai Market',
  storeEmail: 'contact@ikigaimarket.com',
  storePhone: '+221 77 123 45 67',
  currency: 'FCFA',
  timezone: 'Africa/Dakar',
  maintenance: false,
  maintenanceMessage:
    'Le site est actuellement en mode maintenance. Nous revenons très bientôt.'
};
export type StoreSettings = typeof DEFAULT_STORE_SETTINGS;

export const DEFAULT_PREFERENCES = {
  language: 'fr',
  notifications: {
    email: true,
    push: false,
    sms: false,
    orders: true,
    marketing: false
  },
  theme: 'light',
  dashboard: {
    defaultView: 'analytics',
    itemsPerPage: 20,
    autoRefresh: true
  }
};
export type AdminPreferences = typeof DEFAULT_PREFERENCES;

export const EMPTY_PASSWORD = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
};
export type PasswordData = typeof EMPTY_PASSWORD;

/** Méthodes de paiement réellement gérées par le backend (PayTech + espèces). */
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

export const PAYMENT_METHOD_TOGGLES: Array<{
  key: keyof PaymentToggles;
  label: string;
  description: string;
  icon: string;
  color: string;
}> = [
  { key: 'orangeMoneyEnabled', label: 'Orange Money', description: 'Paiement mobile Orange (via PayTech)', icon: 'ri-mobile-line', color: 'bg-orange-500' },
  { key: 'waveEnabled', label: 'Wave', description: 'Paiement mobile Wave (via PayTech)', icon: 'ri-pay-fill', color: 'bg-purple-500' },
  { key: 'cashEnabled', label: 'Espèces', description: 'Paiement à la livraison', icon: 'ri-money-dollar-circle-line', color: 'bg-yellow-500' },
];

export const pickPaymentToggles = (value: Record<string, unknown>): PaymentToggles => {
  const result = { ...DEFAULT_PAYMENT_TOGGLES };
  for (const key of Object.keys(result) as Array<keyof PaymentToggles>) {
    if (typeof value?.[key] === 'boolean') result[key] = value[key] as boolean;
  }
  return result;
};
