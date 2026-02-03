// Types pour les réponses API backend des analyses
export interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  averageOrderValue: number;
  topProducts: Array<{
    id: number;
    name: string;
    sales: number;
    revenue: number;
  }>;
  salesByPeriod: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  categoryStats: Array<{
    category: string;
    revenue: number;
    percentage: number;
  }>;
  trafficSources: Array<{
    source: string;
    visitors: number;
    percentage: number;
  }>;
  conversionRate: number;
  retentionRate: number;
  pagesPerSession: number;
}

export interface AnalyticsFilters {
  startDate?: string;
  endDate?: string;
  period?: '7d' | '30d' | '3m' | '12m';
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

// Service de gestion des analyses
class AnalyticsService {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private refreshAccessToken: () => Promise<{ error: ApiError | null }>;

  constructor(
    getAccessToken: () => string | null,
    getRefreshToken: () => string | null,
    refreshAccessToken: () => Promise<{ error: ApiError | null }>
  ) {
    // Utiliser la variable d'environnement pour l'URL de base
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

  // Récupérer les données d'analyse générales
  async getAnalytics(filters: AnalyticsFilters = {}): Promise<AnalyticsData> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: AnalyticsData }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données d\'analyse manquantes');
    }

    return response.data;
  }

  // Récupérer les statistiques de ventes par période
  async getSalesByPeriod(filters: AnalyticsFilters = {}): Promise<Array<{ date: string; revenue: number; orders: number }>> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics/sales${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Array<{ date: string; revenue: number; orders: number }> }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données de ventes par période manquantes');
    }

    return response.data;
  }

  // Récupérer les statistiques par catégorie
  async getCategoryStats(filters: AnalyticsFilters = {}): Promise<Array<{ category: string; revenue: number; percentage: number }>> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics/categories${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Array<{ category: string; revenue: number; percentage: number }> }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données de statistiques par catégorie manquantes');
    }

    return response.data;
  }

  // Récupérer les sources de trafic
  async getTrafficSources(filters: AnalyticsFilters = {}): Promise<Array<{ source: string; visitors: number; percentage: number }>> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics/traffic${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Array<{ source: string; visitors: number; percentage: number }> }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données de sources de trafic manquantes');
    }

    return response.data;
  }

  // Récupérer les produits les plus populaires
  async getTopProducts(filters: AnalyticsFilters = {}): Promise<Array<{ id: number; name: string; sales: number; revenue: number }>> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics/top-products${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: Array<{ id: number; name: string; sales: number; revenue: number }> }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données des produits populaires manquantes');
    }

    return response.data;
  }

  // Récupérer les métriques de conversion
  async getConversionMetrics(filters: AnalyticsFilters = {}): Promise<{
    conversionRate: number;
    retentionRate: number;
    pagesPerSession: number;
  }> {
    const queryParams = new URLSearchParams();

    if (filters.startDate) queryParams.append('start_date', filters.startDate);
    if (filters.endDate) queryParams.append('end_date', filters.endDate);
    if (filters.period) queryParams.append('period', filters.period);

    const queryString = queryParams.toString();
    const endpoint = `/analytics/conversion${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: {
      conversionRate: number;
      retentionRate: number;
      pagesPerSession: number;
    } }>(endpoint);

    if (!response.data) {
      throw new ApiError('Données de métriques de conversion manquantes');
    }

    return response.data;
  }
}

// Instance singleton - sera initialisée plus tard
let analyticsService: AnalyticsService;

// Fonction d'initialisation
export function initializeAnalyticsService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  analyticsService = new AnalyticsService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance
export function getAnalyticsService(): AnalyticsService {
  if (!analyticsService) {
    throw new Error('AnalyticsService not initialized. Call initializeAnalyticsService first.');
  }
  return analyticsService;
}