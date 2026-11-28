import { API_CONFIG } from '../../lib/apiConfig';

export interface ProductVariant {
  id: number;
  color?: string;
  size?: string;
  weight?: string;
  price: number;
  stock: number;
  sku?: string;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  original_price?: number;
  discount?: number;
  image: string;
  images?: Array<{ id: number; path: string; is_main: boolean }>;
  category?: { id: number; name: string };
  category_id?: number;
  unit: string;
  stock: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  variants?: ProductVariant[];
  colors?: string[];
  sizes?: string[];
  weights?: string[];
}

export interface ProductReview {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  is_verified?: boolean;
  created_at?: string;
  customer_name?: string | null;
}

/** Les options de variantes arrivent parfois en JSON sérialisé : on les normalise sans planter. */
export const parseOptions = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  if (typeof value !== 'string' || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

/** Lecture publique (sans authentification) de l'API. */
export const publicGet = async <T>(endpoint: string): Promise<T> => {
  const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(error.message || `Erreur ${response.status}`);
  }
  return response.json();
};
