/**
 * Configuration centralisée de l'API
 * Utilise cette constante dans tous les fichiers pour éviter la duplication
 */

export const API_CONFIG = {
  // URL de base de l'API
  BASE_URL: import.meta.env?.VITE_API_BASE_URL || 
            (typeof process !== 'undefined' ? (process as any).env?.VITE_API_BASE_URL : null) ||
            'https://api.ikigaimarketsn.com/api/v1',
  
  // Version de l'API
  VERSION: 'v1',
  
  // Endpoints
  ENDPOINTS: {
    // Auth
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    
    // Products
    PRODUCTS: '/products',
    PRODUCTS_PUBLIC: '/products/public',
    
    // Categories
    CATEGORIES: '/categories',
    
    // Cart
    CART: '/cart',
    
    // Orders
    ORDERS: '/orders',
    MY_ORDERS: '/orders/my-orders',
    ORDER_STATS: '/orders/stats',
    
    // Payments
    PAYMENTS: '/payments',
    PAYMENTS_INITIALIZE: '/payments/initialize',
    PAYMENTS_CALLBACK: '/payments/callback',
    PAYMENTS_STATUS: '/payments/status',
    
    // Wishlist
    WISHLIST: '/wishlist',
    
    // Promo Codes
    PROMO_CODES: '/promo-codes',
    PROMO_CODES_VALIDATE: '/client/promo-codes/validate',
    
    // User
    USER: '/users',
    USER_PROFILE: '/users/profile',
    
    // Admin
    ADMIN: '/admin',
    ADMIN_SETTINGS: '/admin/settings',
    ADMIN_ANALYTICS: '/analytics',
  },
  
  // Timeouts (ms)
  TIMEOUTS: {
    DEFAULT: 10000,
    UPLOAD: 60000,
  },
};

/**
 * Helper pour construire les URLs d'API
 */
export function apiUrl(endpoint: string): string {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
}

/**
 * Helper pour les options de fetch avec timeout
 */
export function fetchOptions(options: RequestInit = {}, timeout = API_CONFIG.TIMEOUTS.DEFAULT): RequestInit {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  return {
    ...options,
    signal: controller.signal,
  };
}

export default API_CONFIG;
