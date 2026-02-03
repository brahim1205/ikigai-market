// Types pour les réponses API backend des catégories
export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  color: string;
  image: string | null;
  parent_id: number | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  product_count?: number;
  _links?: {
    self: { href: string };
    update?: { href: string };
    delete?: { href: string };
    restore?: { href: string };
    permanently_delete?: { href: string };
    toggle_status?: { href: string };
    upload_image?: { href: string };
  };
}

export interface CategoryStats {
  total_categories: number;
  active_categories: number;
  inactive_categories: number;
  deleted_categories: number;
  total_products: number;
  average_products_per_category: number;
  categories_with_products: number;
  categories_without_products: number;
  _links: {
    categories: { href: string };
  };
}

export interface PaginatedCategoriesResponse {
  data: Category[];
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

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  description?: string;
  icon: string;
  color: string;
  parent_id?: number;
  display_order: number;
  is_active: boolean;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  parent_id?: number;
  display_order?: number;
  is_active?: boolean;
}

export interface CategoryFilters {
  search?: string;
  parent_id?: number;
  is_active?: boolean;
  include_deleted?: boolean;
  page?: number;
  limit?: number;
  sort_by?: 'name' | 'display_order' | 'created_at';
  sort_order?: 'asc' | 'desc';
}

export interface BulkOperationResult {
  success_count: number;
  error_count: number;
  results: Array<{
    category_id: number;
    success: boolean;
    error?: string;
  }>;
}

export interface UploadImageResponse {
  image_url: string;
  _links: {
    category: { href: string };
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

// Service de gestion des catégories
class CategoryService {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private refreshAccessToken: () => Promise<{ error: ApiError | null }>;
  private initialized: boolean = false;

  constructor(
    getAccessToken: () => string | null,
    getRefreshToken: () => string | null,
    refreshAccessToken: () => Promise<{ error: ApiError | null }>
  ) {
    // Utiliser la configuration d'environnement pour l'URL de base
    // Le backend tourne sur le port 3001 par défaut
    this.baseUrl = (import.meta.env?.VITE_API_BASE_URL as string) ||
                   (process.env?.VITE_API_BASE_URL as string) ||
                   'https://ikiga-market-backend-6a6e.onrender.com/api/v1';
    this.getAccessToken = getAccessToken;
    this.getRefreshToken = getRefreshToken;
    this.refreshAccessToken = refreshAccessToken;
    this.initialized = true;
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
            throw new ApiError('Session expirée. Veuillez vous reconnecter.', 401);
          } catch (refreshError) {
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

      // Erreur réseau ou parsing - ne pas logger, juste throw
      throw new ApiError('Erreur de connexion au serveur', 0);
    }
  }

  // Récupérer toutes les catégories avec filtres et pagination
  async getCategories(filters: CategoryFilters = {}): Promise<PaginatedCategoriesResponse> {
    const queryParams = new URLSearchParams();

    if (filters.search) queryParams.append('search', filters.search);
    if (filters.parent_id !== undefined) queryParams.append('parent_id', filters.parent_id.toString());
    if (filters.is_active !== undefined) queryParams.append('is_active', filters.is_active.toString());
    if (filters.include_deleted !== undefined) queryParams.append('include_deleted', filters.include_deleted.toString());
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.limit) queryParams.append('limit', filters.limit.toString());
    if (filters.sort_by) queryParams.append('sort_by', filters.sort_by);
    if (filters.sort_order) queryParams.append('sort_order', filters.sort_order);

    const queryString = queryParams.toString();
    const endpoint = `/categories${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<any>(endpoint);

    if (!response.data) {
      throw new ApiError('Données des catégories manquantes');
    }

    return {
      data: response.data,
      pagination: response.pagination,
      _links: response._links
    };
  }

  // Récupérer les catégories publiques (pour les clients)
  async getPublicCategories(filters: CategoryFilters = {}): Promise<PaginatedCategoriesResponse> {
    const queryParams = new URLSearchParams();

    if (filters.search) queryParams.append('search', filters.search);
    if (filters.parent_id !== undefined) queryParams.append('parent_id', filters.parent_id.toString());
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.limit) queryParams.append('limit', filters.limit.toString());
    if (filters.sort_by) queryParams.append('sort_by', filters.sort_by);
    if (filters.sort_order) queryParams.append('sort_order', filters.sort_order);

    const queryString = queryParams.toString();
    const endpoint = `/categories/public${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<any>(endpoint);

    if (!response.data) {
      throw new ApiError('Données des catégories manquantes');
    }

    return {
      data: response.data,
      pagination: response.pagination,
      _links: response._links
    };
  }

  // Récupérer les statistiques des catégories
  async getCategoryStats(): Promise<CategoryStats> {
    const response = await this.request<{ success: boolean; data: CategoryStats }>('/categories/stats');

    if (!response.data) {
      throw new ApiError('Statistiques des catégories manquantes');
    }

    return response.data;
  }

  // Récupérer une catégorie par ID
  async getCategoryById(id: number): Promise<Category> {
    const response = await this.request<{ success: boolean; data: Category }>(`/categories/${id}`);

    if (!response.data) {
      throw new ApiError('Données de la catégorie manquantes');
    }

    return response.data;
  }

  // Créer une nouvelle catégorie
  async createCategory(categoryData: CreateCategoryRequest): Promise<Category> {
    const response = await this.request<{ success: boolean; data: Category }>('/categories', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });

    if (!response.data) {
      throw new ApiError('Données de création de catégorie manquantes');
    }

    return response.data;
  }

  // Mettre à jour une catégorie
  async updateCategory(id: number, categoryData: UpdateCategoryRequest): Promise<Category> {
    const response = await this.request<{ success: boolean; data: Category }>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(categoryData),
    });

    if (!response.data) {
      throw new ApiError('Données de mise à jour de catégorie manquantes');
    }

    return response.data;
  }

  // Supprimer une catégorie (soft delete)
  async deleteCategory(id: number): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/categories/${id}`, {
      method: 'DELETE',
    });

    return { message: response.message || 'Catégorie supprimée avec succès' };
  }

  // Restaurer une catégorie supprimée
  async restoreCategory(id: number): Promise<Category> {
    const response = await this.request<{ success: boolean; data: Category }>(`/categories/${id}/restore`, {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Données de restauration de catégorie manquantes');
    }

    return response.data;
  }

  // Supprimer définitivement une catégorie
  async permanentlyDeleteCategory(id: number): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; message?: string }>(`/categories/${id}/permanently-delete`, {
      method: 'DELETE',
    });

    return { message: response.message || 'Catégorie supprimée définitivement' };
  }

  // Changer le statut d'une catégorie
  async toggleCategoryStatus(id: number, isActive: boolean): Promise<Category> {
    const response = await this.request<{ success: boolean; data: Category }>(`/categories/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });

    if (!response.data) {
      throw new ApiError('Données de changement de statut manquantes');
    }

    return response.data;
  }

  // Uploader une image pour une catégorie
  async uploadCategoryImage(id: number, imageFile: File): Promise<UploadImageResponse> {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await this.request<{ success: boolean; data: UploadImageResponse }>(`/categories/${id}/image`, {
      method: 'POST',
      body: formData,
      headers: {
        // Ne pas définir Content-Type pour FormData, le navigateur le fait automatiquement
      },
    });

    if (!response.data) {
      throw new ApiError('Données d\'upload d\'image manquantes');
    }

    return response.data;
  }

  // Opérations en lot : activer plusieurs catégories
  async bulkActivateCategories(categoryIds: number[]): Promise<BulkOperationResult> {
    const response = await this.request<{ success: boolean; data: BulkOperationResult }>('/categories/bulk/activate', {
      method: 'POST',
      body: JSON.stringify({ category_ids: categoryIds }),
    });

    if (!response.data) {
      throw new ApiError('Résultats d\'activation en lot manquants');
    }

    return response.data;
  }

  // Opérations en lot : désactiver plusieurs catégories
  async bulkDeactivateCategories(categoryIds: number[]): Promise<BulkOperationResult> {
    const response = await this.request<{ success: boolean; data: BulkOperationResult }>('/categories/bulk/deactivate', {
      method: 'POST',
      body: JSON.stringify({ category_ids: categoryIds }),
    });

    if (!response.data) {
      throw new ApiError('Résultats de désactivation en lot manquants');
    }

    return response.data;
  }

  // Opérations en lot : supprimer plusieurs catégories
  async bulkDeleteCategories(categoryIds: number[]): Promise<BulkOperationResult> {
    const response = await this.request<{ success: boolean; data: BulkOperationResult }>('/categories/bulk/delete', {
      method: 'POST',
      body: JSON.stringify({ category_ids: categoryIds }),
    });

    if (!response.data) {
      throw new ApiError('Résultats de suppression en lot manquants');
    }

    return response.data;
  }

  // Opérations en lot : restaurer plusieurs catégories
  async bulkRestoreCategories(categoryIds: number[]): Promise<BulkOperationResult> {
    const response = await this.request<{ success: boolean; data: BulkOperationResult }>('/categories/bulk/restore', {
      method: 'POST',
      body: JSON.stringify({ category_ids: categoryIds }),
    });

    if (!response.data) {
      throw new ApiError('Résultats de restauration en lot manquants');
    }

    return response.data;
  }
}

// Instance singleton - sera initialisée plus tard
let categoryService: CategoryService | null = null;

// Fonction d'initialisation
export function initializeCategoryService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  categoryService = new CategoryService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Getter pour l'instance - s'auto-initialise si nécessaire
export function getCategoryService(): CategoryService {
  if (!categoryService) {
    // Auto-initialiser avec des valeurs par défaut
    categoryService = new CategoryService(
      () => null,
      () => null,
      async () => ({ error: null })
    );
  }
  return categoryService;
}
