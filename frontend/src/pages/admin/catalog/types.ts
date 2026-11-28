// Types, constantes et fonctions pures du catalogue admin.

export interface ProductVariant {
  id?: number;
  product_id?: number;
  color?: string;
  size?: string;
  weight?: string;
  price: number;
  stock: number;
  sku?: string;
  is_active?: boolean;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  original_price?: number;
  discount?: number;
  image: string;
  category: string;
  category_id?: number;
  unit: string;
  stock: number;
  is_active: boolean;
  is_featured?: boolean;
  created_at: string;
  updated_at?: string;
  variants?: ProductVariant[];
  colors?: string[] | string | null;
  sizes?: string[] | string | null;
  weights?: string[] | string | null;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
  is_active?: boolean;
  display_order?: number;
  product_count?: number;
}

export interface ProductFormData {
  name: string;
  description: string;
  price: string;
  original_price: string;
  discount: string;
  images: File[];
  imagePreviews: string[];
  category_id: string;
  unit: string;
  stock: string;
  is_active: boolean;
  is_featured: boolean;
  colors: string[];
  sizes: string[];
  weights: string[];
  variants: ProductVariant[];
  hasVariants: boolean;
}

export type ProductFormValue = string | boolean | number | string[];

export const EMPTY_PRODUCT_FORM: ProductFormData = {
  name: '',
  description: '',
  price: '',
  original_price: '',
  discount: '',
  images: [],
  imagePreviews: [],
  category_id: '',
  unit: 'pièce',
  stock: '',
  is_active: true,
  is_featured: false,
  colors: [],
  sizes: [],
  weights: [],
  variants: [],
  hasVariants: false,
};

export const COLOR_OPTIONS = [
  'Rouge', 'Bleu', 'Vert', 'Jaune', 'Orange', 'Violet', 'Rose', 'Noir', 'Blanc', 'Gris', 'Marron', 'Beige', 'Navy', 'Turquoise', 'Bordeaux',
];

export const SIZE_OPTIONS = [
  'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50',
];

export const WEIGHT_OPTIONS = ['100g', '250g', '500g', '1kg', '2kg', '5kg', '10kg', '20kg'];

export const ALL_CATEGORIES = 'Tous les articles';
export const STATUS_OPTIONS = ['Tous', 'Actif', 'Inactif'];
export const STOCK_OPTIONS = ['Tous', 'En stock', 'Faible', 'Rupture'];
export const SORT_OPTIONS = [
  { value: 'created_at', label: 'Date de création' },
  { value: 'name', label: 'Nom' },
  { value: 'price', label: 'Prix' },
  { value: 'stock', label: 'Stock' },
];

export const encodeVariantOptions = (values: string[]) =>
  values.length > 0 ? JSON.stringify(values) : null;

export const parseVariantOptions = (value: Product['colors']): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export interface ProductFilters {
  searchQuery: string;
  selectedCategory: string;
  statusFilter: string;
  stockFilter: string;
  priceRange: { min: string; max: string };
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export const DEFAULT_FILTERS: ProductFilters = {
  searchQuery: '',
  selectedCategory: ALL_CATEGORIES,
  statusFilter: 'Tous',
  stockFilter: 'Tous',
  priceRange: { min: '', max: '' },
  sortBy: 'created_at',
  sortOrder: 'desc',
};

/** Filtre et trie la liste des produits selon les filtres du catalogue. */
export const filterAndSortProducts = (
  products: Product[],
  categories: Category[],
  { searchQuery, selectedCategory, statusFilter, stockFilter, priceRange, sortBy, sortOrder }: ProductFilters
): Product[] => {
  const query = searchQuery.toLowerCase();
  return products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === ALL_CATEGORIES ||
        (product.category_id &&
          categories.find((c) => c.id === product.category_id)?.name === selectedCategory);
      const matchesStatus =
        statusFilter === 'Tous' ||
        (statusFilter === 'Actif' && product.is_active) ||
        (statusFilter === 'Inactif' && !product.is_active);
      const matchesStock =
        stockFilter === 'Tous' ||
        (stockFilter === 'En stock' && product.stock > 0) ||
        (stockFilter === 'Rupture' && product.stock === 0) ||
        (stockFilter === 'Faible' && product.stock > 0 && product.stock <= 10);
      const price = Number.parseFloat(product.price.toString());
      const matchesPrice =
        (!priceRange.min || price >= Number.parseFloat(priceRange.min)) &&
        (!priceRange.max || price <= Number.parseFloat(priceRange.max));

      return matchesSearch && matchesCategory && matchesStatus && matchesStock && matchesPrice;
    })
    .sort((a, b) => {
      let aValue: any = a[sortBy as keyof Product];
      let bValue: any = b[sortBy as keyof Product];

      if (sortBy === 'created_at') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      } else if (sortBy === 'price') {
        aValue = Number.parseFloat(aValue.toString()) || 0;
        bValue = Number.parseFloat(bValue.toString()) || 0;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      }
      return aValue < bValue ? 1 : -1;
    });
};
