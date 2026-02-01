
import { useState, useEffect } from 'react';
import { getCategoryService, type Category } from '../../../services/categoryService';

// Mapping des icônes RemixIcon vers les classes CSS
const iconMap: Record<string, string> = {
  'ri-shopping-basket-line': 'ri-shopping-basket-line',
  'ri-plant-line': 'ri-plant-line',
  'ri-cake-3-line': 'ri-cake-3-line',
  'ri-goblet-line': 'ri-goblet-line',
  'ri-restaurant-line': 'ri-restaurant-line',
  'ri-cup-line': 'ri-cup-line',
  'ri-fridge-line': 'ri-fridge-line',
  'ri-heart-pulse-line': 'ri-heart-pulse-line',
  'ri-apple-line': 'ri-apple-line',
  'ri-leaf-line': 'ri-leaf-line',
  'ri-beer-line': 'ri-beer-line',
  'ri-bread-line': 'ri-bread-line',
};

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [servicesReady, setServicesReady] = useState(false);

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
        <div className="text-center py-16 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border-2 border-dashed border-blue-200">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="ri-folder-3-line text-3xl text-blue-600"></i>
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3">
              Catégories en préparation
            </h3>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Nos catégories de produits arrivent bientôt ! Découvrez notre large sélection de produits frais et bio.
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-blue-600">
              <i className="ri-shopping-bag-line text-xl"></i>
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

      <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
        {categories.map((category) => (
          <a
            key={category.id}
            href={`/catalog?category=${category.slug}`}
            className="group cursor-pointer block"
            title={category.name}
          >
            <div className="rounded-2xl sm:rounded-3xl hover:shadow-lg transition-all duration-300 transform hover:scale-110 aspect-square flex flex-col items-center justify-center p-3 bg-white border border-gray-100 hover:border-[#FF6B35]">
              {/* Image ou icône */}
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 object-cover rounded-lg mb-2"
                />
              ) : (
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-gradient-to-br ${category.color} rounded-lg flex items-center justify-center mb-2`}
                >
                  <i className={`${iconMap[category.icon] || 'ri-shopping-basket-line'} text-lg sm:text-xl lg:text-2xl text-white`}></i>
                </div>
              )}

              {/* Nom de la catégorie */}
              <span className="text-xs sm:text-sm font-medium text-gray-700 group-hover:text-[#FF6B35] transition-colors text-center leading-tight">
                {category.name}
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
