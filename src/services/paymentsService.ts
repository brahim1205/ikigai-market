// Types pour les réponses API backend des paiements
export interface Payment {
  id: string;
  order_id: number;
  amount: number;
  method: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  transaction_id: string | null;
  customer_name: string;
  customer_email: string;
  created_at: string;
  updated_at: string;
  refund_amount?: number;
  refund_reason?: string;
}

export interface PaymentStats {
  total_payments: number;
  total_amount: number;
  successful_payments: number;
  failed_payments: number;
  pending_payments: number;
  refunded_amount: number;
}

export interface PaymentFilters {
  status?: string;
  method?: string;
  start_date?: string;
  end_date?: string;
  customer_email?: string;
  min_amount?: number;
  max_amount?: number;
  page?: number;
  limit?: number;
}

export interface PaginatedPaymentsResponse {
  data: Payment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
  _links: {
    self: { href: string };
    first?: { href: string };
    last?: { href: string };
    next?: { href: string };
    prev?: { href: string };
  };
}

export interface RefundRequest {
  amount: number;
  reason: string;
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

// Service de gestion des paiements
class PaymentsService {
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

  // Récupérer tous les paiements avec filtres et pagination
  async getPayments(filters: PaymentFilters = {}): Promise<PaginatedPaymentsResponse> {
    const queryParams = new URLSearchParams();

    if (filters.status) queryParams.append('status', filters.status);
    if (filters.method) queryParams.append('method', filters.method);
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.customer_email) queryParams.append('customer_email', filters.customer_email);
    if (filters.min_amount !== undefined) queryParams.append('min_amount', filters.min_amount.toString());
    if (filters.max_amount !== undefined) queryParams.append('max_amount', filters.max_amount.toString());
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.limit) queryParams.append('limit', filters.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = `/payments${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Payment[]; pagination: any; _links: any }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données des paiements manquantes');
    }

    return {
      data: response.data,
      pagination: response.pagination,
      _links: response._links
    };
  }

  // Récupérer les statistiques des paiements
  async getPaymentStats(filters: PaymentFilters = {}): Promise<PaymentStats> {
    const queryParams = new URLSearchParams();

    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);

    const queryString = queryParams.toString();
    const endpoint = `/payments/stats${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: PaymentStats }>(endpoint);

    if (!response.data) {
      throw new ApiError('Statistiques des paiements manquantes');
    }

    return response.data;
  }

  // Récupérer un paiement par ID
  async getPaymentById(id: string): Promise<Payment> {
    const response = await this.request<{ success: boolean; data: Payment }>(`/payments/${id}`);

    if (!response.data) {
      throw new ApiError('Données du paiement manquantes');
    }

    return response.data;
  }

  // Traiter un remboursement
  async processRefund(paymentId: string, refundData: RefundRequest): Promise<Payment> {
    const response = await this.request<{ success: boolean; data: Payment }>(`/payments/${paymentId}/refund`, {
      method: 'POST',
      body: JSON.stringify(refundData),
    });

    if (!response.data) {
      throw new ApiError('Données du remboursement manquantes');
    }

    return response.data;
  }

  // Annuler un paiement
  async cancelPayment(paymentId: string): Promise<Payment> {
    const response = await this.request<{ success: boolean; data: Payment }>(`/payments/${paymentId}/cancel`, {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Données d\'annulation du paiement manquantes');
    }

    return response.data;
  }

  // Récupérer les méthodes de paiement disponibles
  async getPaymentMethods(): Promise<Array<{ id: string; name: string; enabled: boolean; config: any }>> {
    const response = await this.request<{ success: boolean; data: Array<{ id: string; name: string; enabled: boolean; config: any }> }>(`/payments/methods`);

    if (!response.data) {
      throw new ApiError('Données des méthodes de paiement manquantes');
    }

    return response.data;
  }

  // Configurer une méthode de paiement
  async configurePaymentMethod(methodId: string, config: any): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/payments/methods/${methodId}`, {
      method: 'PUT',
      body: JSON.stringify(config),
    });

    return { message: response.message || 'Méthode de paiement configurée avec succès' };
  }
}

// Instance singleton - sera initialisée plus tard
let paymentsService: PaymentsService;

// Fonction d'initialisation
export function initializePaymentsService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  paymentsService = new PaymentsService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance
export function getPaymentsService(): PaymentsService {
  if (!paymentsService) {
    throw new Error('PaymentsService not initialized. Call initializePaymentsService first.');
  }
  return paymentsService;
}