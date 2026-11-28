// Types pour les réponses API backend du marketing
import { API_CONFIG } from '../lib/apiConfig';
export interface HomePromoConfig {
  description: string;
  discount: string;
  oldPrice: string;
  newPrice: string;
  code: string;
  ctaLabel: string;
}

export interface Campaign {
  id: string;
  name: string;
  type: 'email' | 'sms' | 'push' | 'social';
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled';
  subject?: string;
  content?: string;
  link_url?: string;
  target_audience: 'all' | 'active' | 'inactive' | 'new' | 'loyal' | 'home_promo';
  scheduled_at?: string;
  sent_at?: string;
  sent_count: number;
  opened_count: number;
  clicked_count: number;
  bounced_count: number;
  unsubscribed_count: number;
  created_at: string;
  updated_at: string;
  created_by?: string;
  home_promo_config?: HomePromoConfig;
}

export interface CampaignStats {
  total_campaigns: number;
  active_campaigns: number;
  total_sent: number;
  total_opened: number;
  total_clicked: number;
  average_open_rate: number;
  average_click_rate: number;
}

export interface CampaignFilters {
  type?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  target_audience?: string;
  page?: number;
  limit?: number;
  sort_by?: 'created_at' | 'sent_at' | 'name';
  sort_order?: 'asc' | 'desc';
}

export interface PaginatedCampaignsResponse {
  data: Campaign[];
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

export interface CreateCampaignRequest {
  name: string;
  type: Campaign['type'];
  subject?: string;
  content?: string;
  target_audience: Campaign['target_audience'];
  scheduled_at?: string;
  link_url?: string;
}

export interface UpdateCampaignRequest {
  name?: string;
  type?: Campaign['type'];
  subject?: string;
  content?: string;
  target_audience?: Campaign['target_audience'];
  scheduled_at?: string;
  status?: Campaign['status'];
  link_url?: string;
}

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  content: string;
  type: 'welcome' | 'promotion' | 'newsletter' | 'reminder' | 'custom';
  is_default: boolean;
  created_at: string;
  updated_at: string;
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

function resolveApiBaseUrl(): string {
  // Utiliser la configuration centralisée
  return API_CONFIG.BASE_URL;
}

// Service de gestion du marketing
class MarketingService {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private refreshAccessToken: () => Promise<{ error: ApiError | null }>;

  constructor(
    getAccessToken: () => string | null,
    getRefreshToken: () => string | null,
    refreshAccessToken: () => Promise<{ error: ApiError | null }>
  ) {
    this.baseUrl = resolveApiBaseUrl();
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
      ...options,
      headers: {
        ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
        ...options.headers,
      },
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

  // Récupérer toutes les campagnes avec filtres et pagination
  async getCampaigns(filters: CampaignFilters = {}): Promise<PaginatedCampaignsResponse> {
    const queryParams = new URLSearchParams();

    if (filters.type) queryParams.append('type', filters.type);
    if (filters.status) queryParams.append('status', filters.status);
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.target_audience) queryParams.append('target_audience', filters.target_audience);
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.limit) queryParams.append('limit', filters.limit.toString());
    if (filters.sort_by) queryParams.append('sort_by', filters.sort_by);
    if (filters.sort_order) queryParams.append('sort_order', filters.sort_order);

    const queryString = queryParams.toString();
    const endpoint = `/campaigns${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: { campaigns: Campaign[]; pagination: any }; links?: any }>(endpoint);

    if (!response.data || !response.data.campaigns) {
      throw new ApiError('Données des campagnes manquantes');
    }

    return {
      data: response.data.campaigns,
      pagination: response.data.pagination,
      _links: response.links
    };
  }

  // Récupérer les statistiques des campagnes
  async getCampaignStats(filters: CampaignFilters = {}): Promise<CampaignStats> {
    const queryParams = new URLSearchParams();

    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);

    const queryString = queryParams.toString();
    const endpoint = `/campaigns/stats${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: CampaignStats }>(endpoint);

    if (!response.data) {
      throw new ApiError('Statistiques des campagnes manquantes');
    }

    return response.data;
  }

  // Récupérer une campagne par ID
  async getCampaignById(id: string): Promise<Campaign> {
    const response = await this.request<{ success: boolean; data: Campaign }>(`/campaigns/${id}`);

    if (!response.data) {
      throw new ApiError('Données de la campagne manquantes');
    }

    return response.data;
  }

  // Créer une nouvelle campagne
  async createCampaign(campaignData: CreateCampaignRequest): Promise<Campaign> {
    const response = await this.request<{ success: boolean; data: Campaign }>(`/campaigns`, {
      method: 'POST',
      body: JSON.stringify(campaignData),
    });

    if (!response.data) {
      throw new ApiError('Données de création de campagne manquantes');
    }

    return response.data;
  }

  // Mettre à jour une campagne
  async updateCampaign(id: string, campaignData: UpdateCampaignRequest): Promise<Campaign> {
    const response = await this.request<{ success: boolean; data: Campaign }>(`/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(campaignData),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour de campagne manquantes');
    }

    return response.data;
  }

  // Supprimer une campagne
  async deleteCampaign(id: string): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/campaigns/${id}`, {
      method: 'DELETE',
    });

    return { message: response.message || 'Campagne supprimée avec succès' };
  }

  // Dupliquer une campagne
  async duplicateCampaign(id: string): Promise<Campaign> {
    const response = await this.request<{ success: boolean; data: Campaign }>(`/campaigns/${id}/duplicate`, {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Données de duplication de campagne manquantes');
    }

    return response.data;
  }

  // Envoyer une campagne immédiatement
  async sendCampaign(id: string): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string; data?: { message?: string } }>(`/campaigns/${id}/send`, {
      method: 'POST',
    });

    return { message: response.data?.message || response.message || 'Campagne publiée' };
  }

  // Annuler une campagne programmée
  async cancelCampaign(id: string): Promise<Campaign> {
    const response = await this.request<{ success: boolean; data: Campaign }>(`/campaigns/${id}/cancel`, {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Données d\'annulation de campagne manquantes');
    }

    return response.data;
  }

  // Récupérer les templates d'email
  async getEmailTemplates(): Promise<EmailTemplate[]> {
    const response = await this.request<{ success: boolean; data: EmailTemplate[] }>(`/templates`);

    if (!response.data) {
      throw new ApiError('Données des templates manquantes');
    }

    return response.data;
  }

  // Créer un template d'email
  async createEmailTemplate(templateData: Omit<EmailTemplate, 'id' | 'created_at' | 'updated_at'>): Promise<EmailTemplate> {
    const response = await this.request<{ success: boolean; data: EmailTemplate }>(`/templates`, {
      method: 'POST',
      body: JSON.stringify(templateData),
    });

    if (!response.data) {
      throw new ApiError('Données de création de template manquantes');
    }

    return response.data;
  }

  // Tester l'envoi d'une campagne
  async testCampaign(id: string, testEmails: string[]): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/campaigns/${id}/test`, {
      method: 'POST',
      body: JSON.stringify({ test_emails: testEmails }),
    });

    return { message: response.message || 'Test envoyé avec succès' };
  }
}

// Instance singleton - sera initialisée plus tard
let marketingService: MarketingService;

// Fonction d'initialisation
export function initializeMarketingService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  marketingService = new MarketingService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance
export function getMarketingService(): MarketingService {
  if (!marketingService) {
    throw new Error('MarketingService not initialized. Call initializeMarketingService first.');
  }
  return marketingService;
}
