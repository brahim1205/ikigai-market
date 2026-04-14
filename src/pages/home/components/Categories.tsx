
import { useState, useEffect } from 'react';
import { getCategoryService, type Category } from '../../../services/categoryService';

const getSolidColor = (gradientColor: string) => {
  if (!gradientColor) return 'bg-orange-500';
  if (gradientColor.includes('green')) return 'bg-green-600';
  if (gradientColor.includes('red')) return 'bg-red-500';
  if (gradientColor.includes('blue')) return 'bg-blue-600';
  if (gradientColor.includes('purple')) return 'bg-purple-600';
  if (gradientColor.includes('orange')) return 'bg-orange-500';
  if (gradientColor.includes('amber')) return 'bg-amber-500';
  if (gradientColor.includes('pink')) return 'bg-pink-500';
  if (gradientColor.includes('rose')) return 'bg-rose-500';
  return 'bg-orange-500';
};

import { 
  ShoppingBasket, 
  Carrot, 
  Cake, 
  Wine, 
  Utensils, 
  Coffee, 
  Refrigerator, 
  HeartPulse, 
  Apple, 
  Leaf, 
  Beer,
  ChefHat,
  PawPrint,
  Soup,
  Drumstick,
  Fish,
  Salad,
  Milk,
  Circle,
  Egg,
  Cookie,
  UtensilsCrossed,
  Pizza,
  Sandwich,
  Croissant,
  Trash2,
  Flame,
  Sprout,
} from 'lucide-react';

// Mapping des icônes Lucide React (noms en français sans accents)
// et aussi les icônes Remix qui sont stockées dans la base de données
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  // Noms français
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
  // Icônes Remix (converties par le backend)
  'ri-shopping-basket-line': ShoppingBasket,
  'ri-carrot-line': Carrot,
  'ri-cake-3-line': Cake,
  'ri-goblet-line': Wine,
  'ri-restaurant-line': Utensils,
  'ri-cup-line': Coffee,
  'ri-fridge-line': Refrigerator,
  'ri-heart-pulse-line': HeartPulse,
  'ri-apple-line': Apple,
  'ri-leaf-line': Leaf,
  'ri-beer-line': Beer,
  'ri-bread-line': ChefHat,
  'ri-shrimp-line': PawPrint,
  'ri-soup-line': Soup,
  'ri-bird-line': Drumstick,
  'ri-footprint-line': Fish,
  'ri-drop-line': Milk,
  'ri-cheese-line': Circle,
  'ri-egg-line': Egg,
  'ri-cookie-line': Cookie,
  'ri-pizza-line': Pizza,
  'ri-delete-bin-line': Trash2,
  'ri-fire-line': Flame,
  'ri-seedling-line': Sprout,
  'ri-plant-line': Leaf,
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [servicesReady, setServicesReady] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  // Vérifier si les services sont initialisés
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Essayer d'initialiser le service de catégories
        const categoryService = getCategoryService();
        // Si on arrive ici, le service est initialisé
        setServicesReady(true);
      } catch (error) {
        // Warning silently ignored;
        // Réessayer dans 1 seconde
        setTimeout(() => {
          try {
            getCategoryService();
            setServicesReady(true);
          } catch (retryError) {
            // Error silently ignored;
            setServicesReady(false);
            setLoading(false);
          }
        }, 1000);
      }
    };

    initializeServices();
  }, []);

  useEffect(() => {
    if (servicesReady) {
      const loadCategories = async () => {
        try {
          const categoryService = getCategoryService();
          const response = await categoryService.getPublicCategories({
            limit: 12 // Limiter à 12 catégories pour l'affichage
          });
          setCategories(response.data);
        } catch (error) {
          // Error silently ignored;
          // En cas d'erreur, utiliser des catégories par défaut
          setCategories([]);
        } finally {
          setLoading(false);
        }
      };

      loadCategories();
    }
  }, [servicesReady]);

  // Fonction pour rendre l'icône
  const renderIcon = (iconName: string, className: string = '') => {
    const IconComponent = iconMap[iconName];
    if (IconComponent) {
      return <IconComponent className={className} />;
    }
    // Fallback vers Panier si l'icône n'existe pas
    return <ShoppingBasket className={className} />;
  };

  if (loading) {
    return (
      <section className="mb-8 sm:mb-12">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">Nos Catégories</h2>
            <p className="text-xs sm:text-sm text-gray-600">Découvrez notre sélection de produits frais et bio</p>
          </div>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="group cursor-pointer">
              <div className="rounded-2xl sm:rounded-3xl bg-gray-200 animate-pulse aspect-square flex items-center justify-center">
                <div className="w-8 h-8 bg-gray-300 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (categories.length === 0) {
    return (
      <section className="mb-8 sm:mb-12">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">Nos Catégories</h2>
            <p className="text-xs sm:text-sm text-gray-600">Découvrez notre sélection de produits frais et bio</p>
          </div>
        </div>
        <div className="text-center py-16 bg-blue-50 rounded-xl border-2 border-dashed border-blue-200">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingBasket className="text-3xl text-blue-600" />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3">
              Catégories en préparation
            </h3>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Nos catégories de produits arrivent bientôt ! Découvrez notre large sélection de produits frais et bio.
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-blue-600">
              <ShoppingBasket className="text-xl" />
              <span className="font-medium">Découvrez nos produits</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">Nos Catégories</h2>
          <p className="text-xs sm:text-sm text-gray-600">Découvrez notre sélection de produits frais et bio</p>
        </div>
      </div>
      <div className={`grid gap-2 sm:gap-4 lg:gap-6 ${categories.length <= 8 ? 'max-w-fit mx-auto' : ''} ${categories.length <= 4 ? 'grid-cols-4 justify-items-center' : categories.length <= 8 ? 'grid-cols-4 sm:grid-cols-8' : 'grid-cols-4 sm:grid-cols-4 lg:grid-cols-8'}`}>
        {categories.map((category, index) => (
          <a
            key={category.id}
            href={`/catalog?category=${encodeURIComponent(category.slug || category.id.toString())}`}
            className={`group cursor-pointer block ${index >= 4 && !showAllCategories ? 'hidden sm:block' : ''} ${index >= 7 && !showAllCategories ? 'lg:hidden' : ''}`}
            title={category.name}
          >
            <div className="rounded-2xl sm:rounded-3xl hover:shadow-lg transition-all duration-300 transform hover:scale-110 aspect-square flex flex-col items-center justify-center p-2 sm:p-3 bg-white border border-gray-100 hover:border-[#FF6B35]">
              {/* Image ou icône */}
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 object-cover rounded-lg mb-2"
                />
              ) : (
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 ${getSolidColor(category.color)} rounded-lg flex items-center justify-center mb-2`}
                >
                  {renderIcon(category.icon, "text-lg sm:text-xl lg:text-2xl text-white")}
                </div>
              )}

              {/* Nom de la catégorie */}
              <span className="text-[10px] sm:text-sm font-medium text-gray-700 group-hover:text-[#FF6B35] transition-colors text-center leading-tight line-clamp-2">
                {category.name}
              </span>
            </div>
          </a>
        ))}
        {/* Bouton "Voir plus" sur desktop */}
        {categories.length > 7 && !showAllCategories && (
          <button
            onClick={() => setShowAllCategories(true)}
            className="group cursor-pointer hidden sm:block"
          >
            <div className="rounded-2xl sm:rounded-3xl hover:shadow-lg transition-all duration-300 transform hover:scale-110 aspect-square flex flex-col items-center justify-center p-3 bg-white border border-gray-100 hover:border-[#FF6B35]">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-orange-500 rounded-lg flex items-center justify-center mb-2">
                <span className="text-lg sm:text-xl lg:text-2xl text-white font-bold">+</span>
              </div>
              <span className="text-xs sm:text-sm font-medium text-gray-700 group-hover:text-[#FF6B35] transition-colors text-center leading-tight">
                Voir plus
              </span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
