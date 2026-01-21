import { ApiError } from '../services/authService';

interface RequestOptions extends RequestInit {
  timeout?: number; // Timeout en millisecondes, défaut 10000ms
}

export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeout = 10000, ...fetchOptions } = options;

  // Créer un AbortController pour gérer le timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json();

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