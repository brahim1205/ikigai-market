import { 
  ShoppingBasket, Carrot, Cake, Wine, Utensils, Coffee, 
  Refrigerator, HeartPulse, Apple, Leaf, Beer, 
  Soup, Drumstick, Fish, Salad, Milk, Egg, Cookie,
  UtensilsCrossed, Pizza, Sandwich, Croissant, Circle, PawPrint,
  ChefHat, Trash2, Flame, Sprout
} from 'lucide-react';

// Mapping des icônes Lucide React (noms en français sans accents)
export const iconComponents: Record<string, React.ComponentType<{ className?: string }>> = {
  'Panier': ShoppingBasket,
  'Carotte': Carrot,
  'Gateau': Cake,
  'Vin': Wine,
  'Ustensiles': Utensils,
  'Cafe': Coffee,
  'Refrigerateur': Refrigerator,
  'Sante': HeartPulse,
  'Pomme': Apple,
  'Feuille': Leaf,
  'Biere': Beer,
  'Pain': ChefHat,
  'Crevettes': PawPrint,
  'Soupe': Soup,
  'Poulet': Drumstick,
  'Poisson': Fish,
  'Salade': Salad,
  'Lait': Milk,
  'Fromage': Circle,
  'Oeuf': Egg,
  'Biscuit': Cookie,
  'Restaurant': UtensilsCrossed,
  'Pizza': Pizza,
  'Sandwich': Sandwich,
  'Croissant': Croissant,
  'Poubelle': Trash2,
  'Piment': Flame,
  'Epice': Sprout,
  'FruitsDeMer': PawPrint,
};

// Mapping inverse des icônes Remix vers les noms français
// Le backend convertit les noms français en icônes Remix lors de la création
const remixToFrenchIcon: Record<string, string> = {
  'ri-shopping-basket-line': 'Panier',
  'ri-carrot-line': 'Carotte',
  'ri-cake-3-line': 'Gateau',
  'ri-goblet-line': 'Vin',
  'ri-restaurant-line': 'Ustensiles',
  'ri-cup-line': 'Cafe',
  'ri-fridge-line': 'Refrigerateur',
  'ri-heart-pulse-line': 'Sante',
  'ri-apple-line': 'Pomme',
  'ri-leaf-line': 'Feuille',
  'ri-beer-line': 'Biere',
  'ri-bread-line': 'Pain',
  'ri-shrimp-line': 'Crevettes',
  'ri-soup-line': 'Soupe',
  'ri-bird-line': 'Poulet',
  'ri-footprint-line': 'Poisson',
  'ri-drop-line': 'Lait',
  'ri-cheese-line': 'Fromage',
  'ri-egg-line': 'Oeuf',
  'ri-cookie-line': 'Biscuit',
  'ri-pizza-line': 'Pizza',
  'ri-sandwich-line': 'Sandwich',
  'ri-delete-bin-line': 'Poubelle',
  'ri-fire-line': 'Piment',
  'ri-seedling-line': 'Epice',
  'ri-plant-line': 'Feuille',
};

// Fonction pour convertir une icône Remix en nom français
export const getFrenchIconName = (iconName: string): string => {
  if (remixToFrenchIcon[iconName]) {
    return remixToFrenchIcon[iconName];
  }
  // Si c'est déjà un nom français ou invalide, retourner tel quel
  return iconName;
};

// Fonction pour rendre une icône
export const renderIcon = (iconName: string, className: string = '') => {
  const IconComponent = iconComponents[iconName];
  if (IconComponent) {
    return <IconComponent className={className} />;
  }
  return <ShoppingBasket className={className} />;
};

// Fonction pour générer un slug à partir d'une chaîne
export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[àâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ùûü]/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const ICON_OPTIONS = [
  { value: 'Carotte', label: 'Carotte', icon: Carrot },
  { value: 'Gateau', label: 'Gateau', icon: Cake },
  { value: 'Vin', label: 'Vin', icon: Wine },
  { value: 'Ustensiles', label: 'Ustensiles', icon: Utensils },
  { value: 'Cafe', label: 'Cafe', icon: Coffee },
  { value: 'Refrigerateur', label: 'Refrigerateur', icon: Refrigerator },
  { value: 'Sante', label: 'Sante', icon: HeartPulse },
  { value: 'Pomme', label: 'Pomme', icon: Apple },
  { value: 'Feuille', label: 'Feuille', icon: Leaf },
  { value: 'Biere', label: 'Biere', icon: Beer },
  { value: 'Pain', label: 'Pain', icon: ChefHat },
  { value: 'Crevettes', label: 'Crevettes', icon: PawPrint },
  { value: 'Soupe', label: 'Soupe', icon: Soup },
  { value: 'Poulet', label: 'Poulet', icon: Drumstick },
  { value: 'Poisson', label: 'Poisson', icon: Fish },
  { value: 'Salade', label: 'Salade', icon: Salad },
  { value: 'Lait', label: 'Lait', icon: Milk },
  { value: 'Fromage', label: 'Fromage', icon: Circle },
  { value: 'Oeuf', label: 'Oeuf', icon: Egg },
  { value: 'Biscuit', label: 'Biscuit', icon: Cookie },
  { value: 'Restaurant', label: 'Restaurant', icon: UtensilsCrossed },
  { value: 'Pizza', label: 'Pizza', icon: Pizza },
  { value: 'Sandwich', label: 'Sandwich', icon: Sandwich },
  { value: 'Croissant', label: 'Croissant', icon: Croissant },
  { value: 'Poubelle', label: 'Poubelle', icon: Trash2 },
  { value: 'Piment', label: 'Piment', icon: Flame },
  { value: 'Epice', label: 'Epice', icon: Sprout },
  { value: 'FruitsDeMer', label: 'Fruits de mer', icon: PawPrint },
];

export const COLOR_OPTIONS = [
  { value: 'from-orange-500 to-orange-600', name: 'Orange' },
  { value: 'from-green-500 to-green-600', name: 'Vert' },
  { value: 'from-blue-500 to-blue-600', name: 'Bleu' },
  { value: 'from-red-500 to-red-600', name: 'Rouge' },
  { value: 'from-purple-500 to-purple-600', name: 'Violet' },
  { value: 'from-cyan-500 to-cyan-600', name: 'Cyan' },
  { value: 'from-indigo-500 to-indigo-600', name: 'Indigo' },
  { value: 'from-emerald-500 to-emerald-600', name: 'Emeraude' },
  { value: 'from-amber-500 to-amber-600', name: 'Ambre' },
  { value: 'from-pink-500 to-pink-600', name: 'Rose' },
];

export interface CategoryFormData {
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  parent_id: string;
  display_order: string;
  is_active: boolean;
}
