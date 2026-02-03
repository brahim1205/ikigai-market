// Types pour les réponses API backend des paramètres
export interface StoreSettings {
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address?: string;
  currency: string;
  timezone: string;
  language: string;
  maintenance_mode: boolean;
  allow_guest_checkout: boolean;
  minimum_order_amount: number;
  free_shipping_threshold: number;
  tax_rate: number;
  business_hours: {
    monday: { open: string; close: string; closed: boolean };
    tuesday: { open: string; close: string; closed: boolean };
    wednesday: { open: string; close: string; closed: boolean };
    thursday: { open: string; close: string; closed: boolean };
    friday: { open: string; close: string; closed: boolean };
    saturday: { open: string; close: string; closed: boolean };
    sunday: { open: string; close: string; closed: boolean };
  };
}

export interface PaymentSettings {
  stripe_enabled: boolean;
  stripe_public_key: string;
  stripe_secret_key: string;
  paypal_enabled: boolean;
  paypal_client_id: string;
  paypal_client_secret: string;
  paydunya_enabled: boolean;
  paydunya_master_key: string;
  paydunya_private_key: string;
  paydunya_token: string;
  paydunya_test_mode: boolean;
  orange_money_enabled: boolean;
  wave_enabled: boolean;
  cash_on_delivery_enabled: boolean;
  bank_transfer_enabled: boolean;
  bank_details?: {
    bank_name: string;
    account_holder: string;
    account_number: string;
    routing_number?: string;
    swift_code?: string;
  };
}

export interface NotificationSettings {
  email_enabled: boolean;
  sms_enabled: boolean;
  push_enabled: boolean;
  order_confirmations: boolean;
  payment_confirmations: boolean;
  shipping_updates: boolean;
  marketing_emails: boolean;
  admin_notifications: boolean;
  low_stock_alerts: boolean;
  smtp_config?: {
    host: string;
    port: number;
    secure: boolean;
    username: string;
    password: string;
    from_email: string;
    from_name: string;
  };
}

export interface SecuritySettings {
  password_min_length: number;
  password_require_uppercase: boolean;
  password_require_lowercase: boolean;
  password_require_numbers: boolean;
  password_require_symbols: boolean;
  session_timeout: number;
  max_login_attempts: number;
  lockout_duration: number;
  two_factor_enabled: boolean;
  ip_whitelist?: string[];
  maintenance_ips?: string[];
}

export interface AdminPreferences {
  language: string;
  theme: 'light' | 'dark' | 'auto';
  timezone: string;
  date_format: string;
  currency_display: string;
  dashboard_layout: 'default' | 'compact' | 'detailed';
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    orders: boolean;
    marketing: boolean;
  };
  dashboard: {
    default_view: string;
    items_per_page: number;
    auto_refresh: boolean;
    refresh_interval: number;
  };
}

// Classe pour gérer les erreurs d'API
export class ApiError extends Error {
  public code: number;
  public fieldErrors: Record<string, string>;

  constructor(message: string, code: number = 500, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

// Service de gestion des paramètres
class SettingsService {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private refreshAccessToken: () => Promise<{ error: ApiError | null }>;

  constructor(
    getAccessToken: () => string | null,
    getRefreshToken: () => string | null,
    refreshAccessToken: () => Promise<{ error: ApiError | null }>
  ) {
    // Utiliser la configuration d'environnement pour l'URL de base
    // Support pour les environnements Vite et Node.js (pour les scripts de build)
    this.baseUrl = (import.meta.env?.VITE_API_BASE_URL as string) ||
                   (process.env?.VITE_API_BASE_URL as string) ||
                   'https://ikiga-market-backend-6a6e.onrender.com/api/v1';
    this.getAccessToken = getAccessToken;
    this.getRefreshToken = getRefreshToken;
    this.refreshAccessToken = refreshAccessToken;
  }

  // Méthode utilitaire pour faire des requêtes HTTP
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    // Obtenir le token d'accès
    const accessToken = this.getAccessToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok || !data.success) {
        // Gérer le refresh automatique pour les erreurs 401 (token expiré)
        if (response.status === 401 && accessToken && !endpoint.includes('/refresh')) {
          try {
            const refreshResult = await this.refreshAccessToken();
            if (!refreshResult.error) {
              // Retry avec le nouveau token
              const newAccessToken = this.getAccessToken();
              if (newAccessToken) {
                const retryConfig: RequestInit = {
                  ...config,
                  headers: {
                    ...config.headers,
                    'Authorization': `Bearer ${newAccessToken}`,
                  },
                };
                const retryResponse = await fetch(url, retryConfig);
                const retryData = await retryResponse.json();

                if (retryResponse.ok && retryData.success) {
                  return retryData;
                }
              }
            }
            // Si refresh échoue ou nouveau token indisponible, rediriger vers login
            throw new ApiError('Session expirée. Veuillez vous reconnecter.', 401);
          } catch (refreshError) {
            // Refresh échoué, lancer une erreur de session expirée
            throw new ApiError('Session expirée. Veuillez vous reconnecter.', 401);
          }
        }

        // Extraire les erreurs de champ
        const fieldErrors: Record<string, string> = {};
        if (data.error?.details) {
          data.error.details.forEach((error: { field: string[]; message: string[] }) => {
            const field = error.field.join('.');
            fieldErrors[field] = error.message.join(', ');
          });
        }

        throw new ApiError(data.error?.message || data.message || 'Erreur API', data.error?.code || response.status, fieldErrors);
      }

      return data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      // Erreur réseau ou parsing
      throw new ApiError('Erreur de connexion au serveur', 0);
    }
  }

  // PARAMÈTRES DE LA BOUTIQUE

  // Récupérer les paramètres de la boutique
  async getStoreSettings(): Promise<StoreSettings> {
    const response = await this.request<{ success: boolean; data: StoreSettings }>(`/settings/store`);

    if (!response.data) {
      throw new ApiError('Paramètres de la boutique manquants');
    }

    return response.data;
  }

  // Mettre à jour les paramètres de la boutique
  async updateStoreSettings(settings: Partial<StoreSettings>): Promise<StoreSettings> {
    const response = await this.request<{ success: boolean; data: StoreSettings }>(`/settings/store`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour des paramètres manquantes');
    }

    return response.data;
  }

  // PARAMÈTRES DE PAIEMENT

  // Récupérer les paramètres de paiement
  async getPaymentSettings(): Promise<PaymentSettings> {
    const response = await this.request<{ success: boolean; data: PaymentSettings }>(`/settings/payments`);

    if (!response.data) {
      throw new ApiError('Paramètres de paiement manquants');
    }

    return response.data;
  }

  // Mettre à jour les paramètres de paiement
  async updatePaymentSettings(settings: Partial<PaymentSettings>): Promise<PaymentSettings> {
    const response = await this.request<{ success: boolean; data: PaymentSettings }>(`/settings/payments`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour des paramètres de paiement manquantes');
    }

    return response.data;
  }

  // Tester la connexion PayDunya
  async testPayDunyaConnection(): Promise<{ success: boolean; message: string }> {
    const response = await this.request<{ success: boolean; message: string }>(`/settings/payments/test-paydunya`, {
      method: 'POST',
    });

    return response;
  }

  // PARAMÈTRES DE NOTIFICATIONS

  // Récupérer les paramètres de notifications
  async getNotificationSettings(): Promise<NotificationSettings> {
    const response = await this.request<{ success: boolean; data: NotificationSettings }>(`/settings/notifications`);

    if (!response.data) {
      throw new ApiError('Paramètres de notifications manquants');
    }

    return response.data;
  }

  // Mettre à jour les paramètres de notifications
  async updateNotificationSettings(settings: Partial<NotificationSettings>): Promise<NotificationSettings> {
    const response = await this.request<{ success: boolean; data: NotificationSettings }>(`/settings/notifications`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour des paramètres de notifications manquantes');
    }

    return response.data;
  }

  // Tester l'envoi d'email
  async testEmailSending(testEmail: string): Promise<{ success: boolean; message: string }> {
    const response = await this.request<{ success: boolean; message: string }>(`/settings/notifications/test-email`, {
      method: 'POST',
      body: JSON.stringify({ test_email: testEmail }),
    });

    return response;
  }

  // PARAMÈTRES DE SÉCURITÉ

  // Récupérer les paramètres de sécurité
  async getSecuritySettings(): Promise<SecuritySettings> {
    const response = await this.request<{ success: boolean; data: SecuritySettings }>(`/settings/security`);

    if (!response.data) {
      throw new ApiError('Paramètres de sécurité manquants');
    }

    return response.data;
  }

  // Mettre à jour les paramètres de sécurité
  async updateSecuritySettings(settings: Partial<SecuritySettings>): Promise<SecuritySettings> {
    const response = await this.request<{ success: boolean; data: SecuritySettings }>(`/settings/security`, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour des paramètres de sécurité manquantes');
    }

    return response.data;
  }

  // PRÉFÉRENCES ADMINISTRATEUR

  // Récupérer les préférences de l'administrateur
  async getAdminPreferences(): Promise<AdminPreferences> {
    const response = await this.request<{ success: boolean; data: AdminPreferences }>(`/settings/admin/preferences`);

    if (!response.data) {
      throw new ApiError('Préférences administrateur manquantes');
    }

    return response.data;
  }

  // Mettre à jour les préférences de l'administrateur
  async updateAdminPreferences(preferences: Partial<AdminPreferences>): Promise<AdminPreferences> {
    const response = await this.request<{ success: boolean; data: AdminPreferences }>(`/settings/admin/preferences`, {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour des préférences manquantes');
    }

    return response.data;
  }

  // RÉINITIALISATION ET SAUVEGARDE

  // Réinitialiser tous les paramètres aux valeurs par défaut
  async resetSettingsToDefaults(): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/settings/reset`, {
      method: 'POST',
    });

    return { message: response.message || 'Paramètres réinitialisés avec succès' };
  }

  // Sauvegarder une sauvegarde des paramètres
  async createSettingsBackup(): Promise<{ backup_id: string; message: string }> {
    const response = await this.request<{ success: boolean; data: { backup_id: string; message: string } }>(`/settings/backup`, {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Données de sauvegarde manquantes');
    }

    return response.data;
  }

  // Restaurer une sauvegarde
  async restoreSettingsBackup(backupId: string): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/settings/backup/${backupId}/restore`, {
      method: 'POST',
    });

    return { message: response.message || 'Sauvegarde restaurée avec succès' };
  }
}

// Instance singleton - sera initialisée plus tard
let settingsService: SettingsService;

// Fonction d'initialisation
export function initializeSettingsService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  settingsService = new SettingsService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance
export function getSettingsService(): SettingsService {
  if (!settingsService) {
    throw new Error('SettingsService not initialized. Call initializeSettingsService first.');
  }
  return settingsService;
}