// Types pour les réponses API backend
import { API_CONFIG } from '../lib/apiConfig';
export interface ApiResponse<T = any> {
  success: boolean;
  code: number;
  message: string;
  data?: T;
  errors?: Array<{ field: string; message: string }>;
}

export interface LoginRequest {
  phone?: string;
  email?: string;
  password: string;
}

export interface RegisterRequest {
  phone: string;
  password: string;
  full_name: string;
  email?: string;
}

export interface AuthTokens {
  accessToken?: string;
  access_token?: string;
  refreshToken?: string;
}

export interface User {
  id: string;
  phone: string;
  firstName?: string;
  lastName?: string;
  full_name?: string;
  role: 'admin' | 'client';
  email?: string;
}

export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
}

export interface RegisterResponse {
  user: User;
  tokens: AuthTokens;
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

// Service d'authentification
class AuthService {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private refreshAccessToken: () => Promise<{ error: ApiError | null }>;

  constructor(
    getAccessToken: () => string | null,
    getRefreshToken: () => string | null,
    refreshAccessToken: () => Promise<{ error: ApiError | null }>
  ) {
    // Utiliser la configuration centralisée
    this.baseUrl = API_CONFIG.BASE_URL;
    this.getAccessToken = getAccessToken;
    this.getRefreshToken = getRefreshToken;
    this.refreshAccessToken = refreshAccessToken;
  }

  private getCSRFToken(): string | null {
    if (typeof document === 'undefined') {
      return null;
    }

    const cookie = document.cookie
      .split('; ')
      .find((item) => item.startsWith('csrf_token='));

    return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null;
  }

  // Méthode utilitaire pour faire des requêtes HTTP
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;

    // Obtenir le token d'accès
    const accessToken = this.getAccessToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
        ...(this.getCSRFToken() && { 'X-CSRF-Token': this.getCSRFToken() as string }),
        ...options.headers,
      },
      credentials: 'include',
      ...options,
    };

    // Créer un AbortController pour le timeout (10 secondes)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, { ...config, signal: controller.signal });
      clearTimeout(timeoutId);
      const data: ApiResponse<T> = await response.json();

      if (!response.ok || !data.success) {
        // Gérer le refresh automatique pour les erreurs 401 (token expiré)
        // Ne pas essayer de refresh pour l'endpoint /refresh lui-même
        if (response.status === 401 && accessToken && !endpoint.includes('/refresh')) {
          // Essayer de rafraîchir le token
          try {
            const refreshResult = await this.refreshAccessToken();
            if (!refreshResult.error) {
              // Retry avec le nouveau token
              const newAccessToken = this.getAccessToken();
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
                const retryData: ApiResponse<T> = await retryResponse.json();

                if (retryResponse.ok && retryData.success) {
                  return retryData;
                }
              } catch (retryError) {
                clearTimeout(retryTimeoutId);
                // Retry échoué, continuer avec l'erreur originale
              }
            }
          } catch (refreshError) {
            // Refresh échoué, continuer avec l'erreur originale
          }
        }

        // Extraire les erreurs de champ
        const fieldErrors: Record<string, string> = {};
        if (data.errors) {
          data.errors.forEach(error => {
            fieldErrors[error.field] = error.message;
          });
        }

        throw new ApiError(data.message || 'Erreur API', data.code || response.status, fieldErrors);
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

  // Login
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<{ user: User; access_token: string; refresh_token?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (!response.data) {
      throw new ApiError('Données de connexion manquantes');
    }

    // Adapter le format de réponse du backend vers le format attendu par le store
    const data = response.data;
    // Normaliser le rôle en minuscule (le backend retourne ADMIN/CLIENT en majuscules)
    const normalizedUser = {
      ...data.user,
      role: data.user.role?.toLowerCase() as 'admin' | 'client',
    };
    return {
      user: normalizedUser,
      tokens: {
        accessToken: data['access_token'],
      },
    };
  }

  // Register
  async register(userData: RegisterRequest): Promise<RegisterResponse> {
    const response = await this.request<{ user: User; access_token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (!response.data) {
      throw new ApiError('Données d\'inscription manquantes');
    }

    // Adapter le format de réponse du backend vers le format attendu par le store
    const data = response.data;
    // Normaliser le rôle en minuscule (le backend retourne ADMIN/CLIENT en majuscules)
    const normalizedUser = {
      ...data.user,
      role: data.user.role?.toLowerCase() as 'admin' | 'client',
    };
    return {
      user: normalizedUser,
      tokens: {
        accessToken: data['access_token'],
      },
    };
  }

  // Logout
  async logout(): Promise<void> {
    // Le refresh token devrait être envoyé dans les headers ou body selon l'implémentation backend
    // Pour l'instant, on fait une requête simple
    await this.request('/auth/logout', {
      method: 'POST',
    });
  }

  // Refresh token
  async refreshToken(): Promise<AuthTokens> {
    const response = await this.request<{ user: User; access_token: string; refresh_token?: string }>('/auth/refresh', {
      method: 'POST',
    });

    if (!response.data) {
      throw new ApiError('Tokens manquants');
    }

    // Adapter le format de réponse
    const data = response.data;
    return {
      accessToken: data['access_token'],
    };
  }

  // Request password reset code
  async forgotPassword(phone: string): Promise<{ message: string }> {
    const response = await this.request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });

    if (!response.data) {
      throw new ApiError('Réponse de demande de réinitialisation manquante');
    }

    return response.data;
  }

  // Verify code and reset password
  async resetPassword(phone: string, verificationCode: string, newPassword: string): Promise<{ message: string }> {
    const response = await this.request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ phone, verificationCode, newPassword }),
    });

    if (!response.data) {
      throw new ApiError('Réponse de réinitialisation de mot de passe manquante');
    }

    return response.data;
  }
}

// Instance singleton - sera initialisée plus tard
let authService: AuthService;

// Fonction d'initialisation
export function initializeAuthService(
  getAccessToken: () => string | null,
  getRefreshToken: () => string | null,
  refreshAccessToken: () => Promise<{ error: ApiError | null }>
) {
  authService = new AuthService(getAccessToken, getRefreshToken, refreshAccessToken);
}

// Fonction pour obtenir le service d'authentification
export function getAuthService(): AuthService {
  if (!authService) {
    initializeAuthService(
      () => null,
      () => null,
      async () => ({ error: null })
    );
  }
  return authService;
}
