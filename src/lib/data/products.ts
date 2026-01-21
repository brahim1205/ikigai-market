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
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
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

export const mockProducts: Product[] = [
  {
    id: 1,
    name: 'Bananes Bio',
    description: 'Bananes bio de qualité supérieure, riches en potassium',
    price: 2500,
    original_price: 3000,
    discount: 17,
    image: '/assets/images/products/bananas.jpg',
    category: 'Fruits & Légumes',
    category_id: 1,
    unit: 'kg',
    stock: 50,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 2,
    name: 'Tomates Cerises',
    description: 'Tomates cerises fraîches et juteuses',
    price: 1800,
    image: '/assets/images/products/cherry-tomatoes.jpg',
    category: 'Fruits & Légumes',
    category_id: 1,
    unit: '500g',
    stock: 30,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 3,
    name: 'Poulet Fermier',
    description: 'Poulet élevé en liberté, sans antibiotiques',
    price: 8500,
    image: '/assets/images/products/free-range-chicken.jpg',
    category: 'Viandes & Poissons',
    category_id: 2,
    unit: 'kg',
    stock: 15,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 4,
    name: 'Fromage de Chèvre',
    description: 'Fromage de chèvre artisanal au lait cru',
    price: 4200,
    original_price: 5000,
    discount: 16,
    image: '/assets/images/products/goat-cheese.jpg',
    category: 'Produits Laitiers',
    category_id: 3,
    unit: '200g',
    stock: 8,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 5,
    name: 'Pain Complet Bio',
    description: 'Pain complet bio au levain naturel',
    price: 1200,
    image: '/assets/images/products/whole-wheat-bread.jpg',
    category: 'Épicerie',
    category_id: 4,
    unit: 'unité',
    stock: 25,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 6,
    name: 'Jus d\'Orange Pressé',
    description: 'Jus d\'orange frais pressé à froid',
    price: 3500,
    image: '/assets/images/products/fresh-orange-juice.jpg',
    category: 'Boissons',
    category_id: 5,
    unit: '1L',
    stock: 12,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 7,
    name: 'Saumon Frais',
    description: 'Filet de saumon frais de Norvège',
    price: 12500,
    original_price: 15000,
    discount: 17,
    image: '/assets/images/products/fresh-salmon.jpg',
    category: 'Viandes & Poissons',
    category_id: 2,
    unit: '500g',
    stock: 6,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 8,
    name: 'Lait d\'Amande Bio',
    description: 'Lait d\'amande bio sans sucre ajouté',
    price: 2800,
    image: '/assets/images/products/almond-milk.jpg',
    category: 'Boissons',
    category_id: 5,
    unit: '1L',
    stock: 20,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 9,
    name: 'Avocats Hass',
    description: 'Avocats frais et mûrs à point',
    price: 3200,
    image: '/assets/images/products/avocados.jpg',
    category: 'Fruits & Légumes',
    category_id: 1,
    unit: 'kg',
    stock: 18,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 10,
    name: 'Miel de Lavande',
    description: 'Miel pur de lavande des Alpes',
    price: 6500,
    original_price: 7500,
    discount: 13,
    image: '/assets/images/products/lavender-honey.jpg',
    category: 'Épicerie',
    category_id: 4,
    unit: '500g',
    stock: 10,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 11,
    name: 'Thé Vert Bio',
    description: 'Thé vert bio en feuilles entières',
    price: 3800,
    image: '/assets/images/products/green-tea.jpg',
    category: 'Boissons',
    category_id: 5,
    unit: '100g',
    stock: 15,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 12,
    name: 'Quinoa Bio',
    description: 'Quinoa bio de haute qualité',
    price: 4500,
    image: '/assets/images/products/quinoa.jpg',
    category: 'Épicerie',
    category_id: 4,
    unit: '500g',
    stock: 22,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 13,
    name: 'Huile d\'Olive Extra Vierge',
    description: 'Huile d\'olive extra vierge de première pression',
    price: 8900,
    original_price: 10500,
    discount: 15,
    image: '/assets/images/products/olive-oil.jpg',
    category: 'Épicerie',
    category_id: 4,
    unit: '750ml',
    stock: 12,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 14,
    name: 'Saumon Fumé',
    description: 'Saumon fumé artisanal au bois de hêtre',
    price: 15200,
    image: '/assets/images/products/smoked-salmon.jpg',
    category: 'Viandes & Poissons',
    category_id: 2,
    unit: '200g',
    stock: 7,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 15,
    name: 'Yaourt Nature Bio',
    description: 'Yaourt nature bio au lait entier',
    price: 1800,
    image: '/assets/images/products/plain-yogurt.jpg',
    category: 'Produits Laitiers',
    category_id: 3,
    unit: '500g',
    stock: 25,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  },
  {
    id: 16,
    name: 'Pâtes Complètes Bio',
    description: 'Pâtes complètes bio sans gluten',
    price: 2900,
    image: '/assets/images/products/whole-wheat-pasta.jpg',
    category: 'Épicerie',
    category_id: 4,
    unit: '500g',
    stock: 30,
    is_active: true,
    created_at: '2024-01-10T08:00:00Z',
    updated_at: '2024-01-10T08:00:00Z'
  }
];