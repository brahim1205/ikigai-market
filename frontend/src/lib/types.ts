// Types partagés du catalogue public.

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  original_price?: number;
  discount?: number;
  image: string;
  category: string;
  category_id: number;
  unit: string;
  stock: number;
  is_active: boolean;
  is_featured?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
  display_order: number;
  product_count?: number;
}

