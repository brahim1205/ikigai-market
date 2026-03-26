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

export const mockCategories: Category[] = [
  { id: 1, name: 'Fruits & Légumes', display_order: 1 },
  { id: 2, name: 'Viandes & Poissons', display_order: 2 },
  { id: 3, name: 'Produits Laitiers', display_order: 3 },
  { id: 4, name: 'Épicerie', display_order: 4 },
  { id: 5, name: 'Boissons', display_order: 5 }
];

export const mockProducts: Product[] = [];
