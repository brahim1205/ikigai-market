import { ApiError } from '../services/authService';
import { useAuthStore } from '../store/useAuthStore';
import { API_CONFIG } from './apiConfig';

export { ApiError }; // Export ApiError for use in components

/** Vrai si l'erreur correspond à une session absente ou expirée. */
export const isAuthError = (error: unknown): boolean =>
  error instanceof ApiError &&
  (Number(error.code) === 401 || /UNAUTHORIZED|TOKEN/i.test(String(error.code)));

export interface RequestOptions extends RequestInit {
  timeout?: number; // Timeout en millisecondes, défaut 10000ms
  skipAuth?: boolean; // Skip automatic token refresh for this request
}

// Flag to prevent multiple concurrent refresh attempts
let isRefreshing = false;
let refreshPromise: Promise<any> | null = null;

// Utiliser la configuration centralisée
const resolveApiBaseUrl = () => API_CONFIG.BASE_URL;

const getCSRFToken = (): string | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith('csrf_token='));

  return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null;
};

export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeout = 10000, skipAuth = false, ...fetchOptions } = options;

  // Créer un AbortController pour gérer le timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  // Construire l'URL complète si c'est un chemin relatif
  let fullUrl = url;
  if (!url.startsWith('http')) {
    const baseUrl = resolveApiBaseUrl();
    fullUrl = `${baseUrl}${url.startsWith('/') ? url : '/' + url}`;
  }

  // Obtenir le token d'accès depuis le store
  const accessToken = useAuthStore.getState().accessToken;
  const csrfToken = getCSRFToken();

  try {
    const response = await fetch(fullUrl, {
      ...fetchOptions,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
        ...(csrfToken && { 'X-CSRF-Token': csrfToken }),
        ...fetchOptions.headers,
      },
      credentials: 'include', // Required for cross-origin cookies
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

    // Handle 401 errors with automatic token refresh
    if (response.status === 401 && !skipAuth && (accessToken || useAuthStore.getState().user)) {
      // Try to refresh token and retry the request
      try {
        const newToken = await refreshTokenIfNeeded();
        if (newToken) {
          // Retry the request with new token
          return apiRequest<T>(url, { ...options, skipAuth: true });
        }
      } catch (refreshError) {
        // Refresh failed, user will be logged out automatically
        console.warn('Token refresh failed, user logged out');
      }
    }

    if (!response.ok || !data.success) {
      // Extraire les erreurs de champ
      const fieldErrors: Record<string, string> = {};
      if (data.errors) {
        data.errors.forEach((error: { field: string; message: string }) => {
          fieldErrors[error.field] = error.message;
        });
      } else if (data.error?.details) {
        data.error.details.forEach((error: { field: string[]; message: string[] }) => {
          const field = error.field.join('.');
          fieldErrors[field] = error.message.join(', ');
        });
      }

      throw new ApiError(
        data.error?.message || data.message || 'Erreur API',
        data.error?.code || response.status,
        fieldErrors
      );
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

// Function to refresh token with concurrency control
async function refreshTokenIfNeeded(): Promise<string | null> {
  // If refresh is already in progress, wait for it
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  // Check if user is still logged in
  const { user } = useAuthStore.getState();
  if (!user) {
    return null;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const { error } = await useAuthStore.getState().refreshAccessToken();
      if (error) {
        throw error;
      }
      return useAuthStore.getState().accessToken;
    } catch (error) {
      // Refresh failed, sign out user
      useAuthStore.getState().signOut();
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}
