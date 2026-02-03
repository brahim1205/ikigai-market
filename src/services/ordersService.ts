// Types pour les réponses API backend des commandes
export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  variant?: string;
}

export interface Order {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  user_phone?: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  total: number;
  subtotal: number;
  shipping_cost: number;
  tax_amount: number;
  discount_amount: number;
  shipping_address: {
    street: string;
    city: string;
    postal_code: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  billing_address?: {
    street: string;
    city: string;
    postal_code: string;
    country: string;
  };
  items: OrderItem[];
  notes?: string;
  tracking_number?: string;
  created_at: string;
  updated_at: string;
  delivered_at?: string;
}

export interface OrderStats {
  total_orders: number;
  total_revenue: number;
  pending_orders: number;
  confirmed_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  average_order_value: number;
}

export interface OrderFilters {
  status?: string;
  payment_status?: string;
  start_date?: string;
  end_date?: string;
  user_id?: number;
  user_email?: string;
  min_total?: number;
  max_total?: number;
  page?: number;
  limit?: number;
  sort_by?: 'created_at' | 'total' | 'status';
  sort_order?: 'asc' | 'desc';
}

export interface PaginatedOrdersResponse {
  data: Order[];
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

export interface UpdateOrderStatusRequest {
  status: Order['status'];
  notes?: string;
}

export interface InvoiceData {
  order: Order;
  invoice_number: string;
  issued_at: string;
  due_date?: string;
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

// Service de gestion des commandes
class OrdersService {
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

    // Créer un AbortController pour le timeout (10 secondes)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, { ...config, signal: controller.signal });
      clearTimeout(timeoutId);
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
                const retryController = new AbortController();
                const retryTimeoutId = setTimeout(() => retryController.abort(), 10000);

                try {
                  const retryResponse = await fetch(url, { ...retryConfig, signal: retryController.signal });
                  clearTimeout(retryTimeoutId);
                  const retryData = await retryResponse.json();

                  if (retryResponse.ok && retryData.success) {
                    return retryData;
                  }
                } catch (retryError) {
                  // Erreur lors de la tentative de retry
                  throw new ApiError('Erreur lors de la reconnexion automatique', 401);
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
      clearTimeout(timeoutId);

      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError('La requête a expiré. Veuillez réessayer.', 408);
      }

      // Erreur réseau ou parsing
      throw new ApiError('Erreur de connexion au serveur', 0);
    }
  }

  // Récupérer toutes les commandes avec filtres et pagination
  async getOrders(filters: OrderFilters = {}): Promise<PaginatedOrdersResponse> {
    const queryParams = new URLSearchParams();

    if (filters.status) queryParams.append('status', filters.status);
    if (filters.payment_status) queryParams.append('payment_status', filters.payment_status);
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.user_id) queryParams.append('user_id', filters.user_id.toString());
    if (filters.user_email) queryParams.append('user_email', filters.user_email);
    if (filters.min_total !== undefined) queryParams.append('min_total', filters.min_total.toString());
    if (filters.max_total !== undefined) queryParams.append('max_total', filters.max_total.toString());
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.limit) queryParams.append('limit', filters.limit.toString());
    if (filters.sort_by) queryParams.append('sort_by', filters.sort_by);
    if (filters.sort_order) queryParams.append('sort_order', filters.sort_order);

    const queryString = queryParams.toString();
    const endpoint = `/orders${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Order[]; pagination: any; _links: any }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données des commandes manquantes');
    }

    return {
      data: response.data,
      pagination: response.pagination,
      _links: response._links
    };
  }

  // Récupérer les statistiques des commandes
  async getOrderStats(filters: OrderFilters = {}): Promise<OrderStats> {
    const queryParams = new URLSearchParams();

    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);

    const queryString = queryParams.toString();
    const endpoint = `/orders/stats${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: OrderStats }>(endpoint);

    if (!response.data) {
      throw new ApiError('Statistiques des commandes manquantes');
    }

    return response.data;
  }

  // Récupérer une commande par ID
  async getOrderById(id: number): Promise<Order> {
    const response = await this.request<{ success: boolean; data: Order }>(`/orders/${id}`);

    if (!response.data) {
      throw new ApiError('Données de la commande manquantes');
    }

    return response.data;
  }

  // Mettre à jour le statut d'une commande
  async updateOrderStatus(id: number, statusData: UpdateOrderStatusRequest): Promise<Order> {
    const response = await this.request<{ success: boolean; data: Order }>(`/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(statusData),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour du statut manquantes');
    }

    return response.data;
  }

  // Ajouter un numéro de suivi
  async addTrackingNumber(id: number, trackingNumber: string): Promise<Order> {
    const response = await this.request<{ success: boolean; data: Order }>(`/orders/${id}/tracking`, {
      method: 'PUT',
      body: JSON.stringify({ tracking_number: trackingNumber }),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour du numéro de suivi manquantes');
    }

    return response.data;
  }

  // Annuler une commande
  async cancelOrder(id: number, reason?: string): Promise<Order> {
    const response = await this.request<{ success: boolean; data: Order }>(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });

    if (!response.data) {
      throw new ApiError('Données d\'annulation de commande manquantes');
    }

    return response.data;
  }

  // Générer une facture PDF
  async generateInvoice(id: number): Promise<Blob> {
    const response = await this.request<Blob>(`/orders/${id}/invoice`, {
      headers: {
        'Accept': 'application/pdf',
      },
    });

    return response;
  }

  // Récupérer les données de facture
  async getInvoiceData(id: number): Promise<InvoiceData> {
    const response = await this.request<{ success: boolean; data: InvoiceData }>(`/orders/${id}/invoice-data`);

    if (!response.data) {
      throw new ApiError('Données de facture manquantes');
    }

    return response.data;
  }

  // Envoyer la localisation via WhatsApp
  async sendLocationViaWhatsApp(id: number, phoneNumber: string): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/orders/${id}/send-location`, {
      method: 'POST',
      body: JSON.stringify({ phone_number: phoneNumber }),
    });

    return { message: response.message || 'Localisation envoyée avec succès' };
  }

  // Opérations en lot : mettre à jour le statut de plusieurs commandes
  async bulkUpdateOrderStatus(orderIds: number[], status: Order['status']): Promise<Array<{ order_id: number; success: boolean; error?: string }>> {
    const response = await this.request<{ success: boolean; data: Array<{ order_id: number; success: boolean; error?: string }> }>(`/orders/bulk/status`, {
      method: 'POST',
      body: JSON.stringify({ order_ids: orderIds, status }),
    });

    if (!response.data) {
      throw new ApiError('Résultats de mise à jour en lot manquants');
    }

    return response.data;
  }
}

// Instance singleton - sera initialisée plus tard
let ordersService: OrdersService;

// Fonction d'initialisation
export function initializeOrdersService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  ordersService = new OrdersService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance
export function getOrdersService(): OrdersService {
  if (!ordersService) {
    throw new Error('OrdersService not initialized. Call initializeOrdersService first.');
  }
  return ordersService;
}