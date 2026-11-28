// Enregistrement d'un produit et de ses photos via l'API d'administration.
import { API_CONFIG } from '../../../lib/apiConfig';
import { useAuthStore } from '../../../store/useAuthStore';
import { draftToPayload, type GalleryItem, type ProductDraft } from './productForm';

async function adminFetch<T = any>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
    ...init,
    headers: {
      ...(!(init.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    const error = data?.error ?? data;
    const details =
      error?.details && typeof error.details === 'object'
        ? Object.values(error.details as Record<string, string[] | string>)
            .flat()
            .join(' ')
        : '';
    throw new Error([error?.message || `Erreur ${response.status}`, details].filter(Boolean).join(' : '));
  }
  return data as T;
}

export interface ProductImageRef {
  id: number;
  path: string;
  is_main: boolean;
}

/** Photos actuelles d'un produit (avec leurs identifiants, nécessaires pour les modifier). */
export async function fetchProductImages(productId: number): Promise<ProductImageRef[]> {
  const res = await adminFetch<{ data?: { images?: ProductImageRef[]; product_images?: ProductImageRef[]; image?: string } }>(
    `/products/${productId}`
  );
  const images = res.data?.images ?? res.data?.product_images ?? [];
  if (images.length === 0 && res.data?.image) return [{ id: -1, path: res.data.image, is_main: true }];
  // Image principale en premier
  return [...images].sort((a, b) => Number(b.is_main) - Number(a.is_main));
}

/** Création : un seul envoi multipart, la première photo devient la principale. */
export async function createProduct(draft: ProductDraft, gallery: GalleryItem[]): Promise<void> {
  const payload = draftToPayload(draft);
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === null || value === undefined) continue;
    form.append(key, String(value));
  }
  for (const item of gallery) if (item.kind === 'new') form.append('images', item.file);
  await adminFetch('/products', { method: 'POST', body: form });
}

/**
 * Modification : les champs en JSON, puis les photos (suppressions, ajouts, choix de la principale).
 * Renvoie les messages des opérations photo qui ont échoué, sans annuler le reste.
 */
export async function updateProduct(
  productId: number,
  draft: ProductDraft,
  gallery: GalleryItem[],
  original: ProductImageRef[]
): Promise<string[]> {
  await adminFetch(`/products/${productId}`, { method: 'PUT', body: JSON.stringify(draftToPayload(draft)) });

  const problems: string[] = [];
  const keptIds = new Set(gallery.filter((g) => g.kind === 'existing').map((g) => (g as { id: number }).id));

  // 1. Photos retirées
  for (const img of original) {
    if (img.id > 0 && !keptIds.has(img.id)) {
      try {
        await adminFetch(`/products/${productId}/images/${img.id}`, { method: 'DELETE' });
      } catch (err) {
        problems.push(`Suppression d’une photo : ${(err as Error).message}`);
      }
    }
  }

  // 2. Nouvelles photos (la première de la galerie devient principale si c'est une nouvelle)
  for (const [index, item] of gallery.entries()) {
    if (item.kind !== 'new') continue;
    const form = new FormData();
    form.append('image', item.file);
    try {
      await adminFetch(`/products/${productId}/images?is_main=${index === 0}`, { method: 'POST', body: form });
    } catch (err) {
      problems.push(`${item.file.name} : ${(err as Error).message}`);
    }
  }

  // 3. Une photo existante placée en premier devient la principale
  const first = gallery[0];
  const previousMain = original.find((img) => img.is_main)?.id;
  if (first?.kind === 'existing' && first.id > 0 && first.id !== previousMain) {
    try {
      await adminFetch(`/products/${productId}/images/${first.id}/main`, { method: 'PATCH' });
    } catch (err) {
      problems.push(`Photo principale : ${(err as Error).message}`);
    }
  }

  return problems;
}
