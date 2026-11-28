/**
 * Constantes de l'application IKIGAI Market
 * Centralise tous les magic numbers et strings
 */

// =============================================================================
// TARIFS DE LIVRAISON
// =============================================================================
export const DELIVERY_PRICING: Record<string, number> = {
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

export const DEFAULT_DELIVERY_FEE = 3000;

// =============================================================================
// COMMANDES
// =============================================================================
export const ORDER_CONFIG = {
  MINIMUM_ORDER_AMOUNT: 1000, // Montant minimum en CFA
  PENDING_CLEANUP_HOURS: 24, // Heures avant suppression commandes impayées
  ORDER_ID_PREFIX: 'ORD-',
  ORDER_ITEM_ID_PREFIX: 'ORI-',
};

// Statuts de commande
export const ORDER_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
} as const;

// Statuts de paiement
export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
} as const;

// Méthodes de paiement
export const PAYMENT_METHODS = {
  ORANGE_MONEY: 'orange_money',
  WAVE: 'wave',
  CASH_ON_DELIVERY: 'cash_on_delivery',
} as const;

// =============================================================================
// PAGINATION
// =============================================================================
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MIN_LIMIT: 1,
};

// =============================================================================
// PRODUITS
// =============================================================================
export const PRODUCT_CONFIG = {
  MAX_NAME_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_PRICE: 999999.99,
  MAX_DISCOUNT_PERCENTAGE: 100,
};

// =============================================================================
// AUTHENTIFICATION
// =============================================================================
export const AUTH_CONFIG = {
  ACCESS_TOKEN_EXPIRY: 15 * 60 * 1000, // 15 minutes en ms
  REFRESH_TOKEN_EXPIRY: 7 * 24 * 60 * 60 * 1000, // 7 jours en ms
  PASSWORD_RESET_CODE_EXPIRY: 15 * 60 * 1000, // 15 minutes
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_ATTEMPTS_WINDOW: 15 * 60 * 1000, // 15 minutes
  BLOCK_DURATION: 15 * 60 * 1000, // 15 minutes
  RATE_LIMIT_AUTH: 5,
  RATE_LIMIT_API: 100,
  RATE_LIMIT_PAYMENT: 10,
};

// =============================================================================
// CACHE
// =============================================================================
export const CACHE_CONFIG = {
  PRODUCTS_TTL: 300, // 5 minutes
  CATEGORIES_TTL: 1800, // 30 minutes
  PRODUCT_STATS_TTL: 600, // 10 minutes
};

// =============================================================================
// NOTIFICATIONS
// =============================================================================
export const NOTIFICATION_CONFIG = {
  ORDER_CREATED_TITLE: 'Nouvelle commande',
  PAYMENT_SUCCESS_TITLE: 'Paiement confirmé',
  PAYMENT_FAILED_TITLE: 'Paiement échoué',
};

// =============================================================================
// MESSAGES D'ERREUR
// =============================================================================
export const ERROR_MESSAGES = {
  GENERIC: 'Une erreur inattendue s\'est produite',
  NOT_FOUND: 'Ressource non trouvée',
  UNAUTHORIZED: 'Non autorisé',
  FORBIDDEN: 'Accès interdit',
  VALIDATION_ERROR: 'Données invalides',
  PAYMENT_FAILED: 'Paiement échoué',
  STOCK_INSUFFICIENT: 'Stock insuffisant',
};

// =============================================================================
// RÉGEX ET FORMATS
// =============================================================================
export const REGEX = {
  PHONE_SENEGAL: /^(?:221|\+221)?(77|78|70|76|75)[0-9]{7}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};
