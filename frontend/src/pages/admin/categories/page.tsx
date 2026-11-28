import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable, AdminPagination } from 'components/admin';
import { SuccessDialog, ConfirmDialog, ErrorDialog } from 'components/ui';
import { getCategoryService, type Category, type CategoryStats, type CreateCategoryRequest, type UpdateCategoryRequest, type CategoryFilters, ApiError } from '../../../services/categoryService';
import { 
  ShoppingBasket, Carrot, Cake, Wine, Utensils, Coffee, 
  Refrigerator, HeartPulse, Apple, Leaf, Beer, 
  Soup, Drumstick, Fish, Salad, Milk, Egg, Cookie,
  UtensilsCrossed, Pizza, Sandwich, Croissant, Circle, PawPrint,
  ChefHat, Trash2, Flame, Sprout, Edit
} from 'lucide-react';

// Mapping des icônes Lucide React (noms en français sans accents)
const iconComponents: Record<string, React.ComponentType<{ className?: string }>> = {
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
const getFrenchIconName = (iconName: string): string => {
  if (remixToFrenchIcon[iconName]) {
    return remixToFrenchIcon[iconName];
  }
  // Si c'est déjà un nom français ou invalide, retourner tel quel
  return iconName;
};

// Fonction pour rendre une icône
const renderIcon = (iconName: string, className: string = '') => {
  const IconComponent = iconComponents[iconName];
  if (IconComponent) {
    return <IconComponent className={className} />;
  }
  return <ShoppingBasket className={className} />;
};

export default function CategoriesPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryStats, setCategoryStats] = useState<CategoryStats | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [servicesReady, setServicesReady] = useState(false);
  const [successDialog, setSuccessDialog] = useState({
    isOpen: false,
    title: '',
    message: ''
  });
  const [errorDialog, setErrorDialog] = useState({
    isOpen: false,
    title: '',
    message: ''
  });
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    categoryId: 0,
    categoryName: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false
  });

  // Helper function to handle session expired errors
  const handleSessionExpired = (err: any) => {
    if (err instanceof ApiError && err.code === 401 && err.message.includes('Session expirée')) {
      navigate('/login');
      return true;
    }
    return false;
  };

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'Carotte', // Icône par défaut
    color: 'from-orange-500 to-orange-600',
    parent_id: '',
    display_order: '0',
    is_active: true
  });

  // State pour suivre si le slug a été modifié manuellement
  const [slugManuallyModified, setSlugManuallyModified] = useState(false);

  // State pour les sections dépliables (icônes et couleurs)
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Fonction pour générer un slug à partir d'une chaîne
  const generateSlug = (text: string): string => {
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

  const iconOptions = [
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

  const colorOptions = [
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

  // Initialize services and check admin status
  useEffect(() => {
    const init = async () => {
      try {
        const categoryService = getCategoryService();
        setServicesReady(true);

        // Check admin status
        if (user) {
          const isAdminUser = user.role === 'admin';
          setIsAdmin(isAdminUser);
        }
      } catch (error) {
        // Silently fail
        setServicesReady(false);
      }
    };

    init();
  }, [user]);

  // Load categories
  useEffect(() => {
    if (servicesReady && isAdmin) {
      loadCategories();
    }
  }, [servicesReady, isAdmin, pagination.page]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const filters: CategoryFilters = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (searchQuery) {
        filters.search = searchQuery;
      }

      const response = await getCategoryService().getCategories(filters);
      
      if (response.data) {
        setCategories(response.data);
        
        // Update pagination
        if (response.pagination) {
          setPagination(prev => ({
            ...prev,
            total: response.pagination.total || 0,
            total_pages: response.pagination.total_pages || 0,
            has_next: response.pagination.has_next || false,
            has_prev: response.pagination.has_prev || false
          }));
        }
      }

      // Load stats
      try {
        const statsResponse = await getCategoryService().getCategoryStats();
        setCategoryStats(statsResponse);
      } catch {
        // Silently fail
      }
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setErrorDialog({
          isOpen: true,
          title: 'Erreur de chargement',
          message: err instanceof Error ? err.message : 'Impossible de charger les catégories'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = () => {
    setEditingCategory(null);
    setSlugManuallyModified(false);
    setFormData({
      name: '',
      slug: '',
      description: '',
      icon: 'Carotte',
      color: 'from-orange-500 to-orange-600',
      parent_id: '',
      display_order: '0',
      is_active: true
    });
    setShowCategoryModal(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setSlugManuallyModified(true);
    // Convertir l'icône Remix en nom français pour l'affichage dans le formulaire
    const frenchIcon = getFrenchIconName(category.icon || 'Panier');
    setFormData({
      name: category.name,
      slug: category.slug || '',
      description: category.description || '',
      icon: frenchIcon,
      color: category.color || 'from-orange-500 to-orange-600',
      parent_id: category.parent_id?.toString() || '',
      display_order: category.display_order?.toString() || '0',
      is_active: category.is_active ?? true
    });
    setShowCategoryModal(true);
  };

  const handleDeleteClick = (categoryId: number, categoryName: string) => {
    setDeleteDialog({
      isOpen: true,
      categoryId,
      categoryName
    });
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      await getCategoryService().deleteCategory(deleteDialog.categoryId);
      
      setSuccessDialog({
        isOpen: true,
        title: 'Catégorie supprimée',
        message: `La catégorie "${deleteDialog.categoryName}" a été supprimée avec succès.`
      });
      
      await loadCategories();
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setErrorDialog({
          isOpen: true,
          title: 'Erreur de suppression',
          message: err instanceof Error ? err.message : 'Impossible de supprimer la catégorie'
        });
      }
    } finally {
      setDeleteDialog({
        isOpen: false,
        categoryId: 0,
        categoryName: ''
      });
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setErrorDialog({
        isOpen: true,
        title: 'Erreur de validation',
        message: 'Le nom de la catégorie est requis'
      });
      return;
    }

    try {
      setLoading(true);
      
      const data: CreateCategoryRequest = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        icon: formData.icon,
        color: formData.color,
        parent_id: formData.parent_id ? parseInt(formData.parent_id) : undefined,
        display_order: parseInt(formData.display_order),
        is_active: formData.is_active
      };

      console.log('🔍 Données catégorie:', JSON.stringify(data, null, 2));

      if (editingCategory) {
        const updateData: UpdateCategoryRequest = data;
        await getCategoryService().updateCategory(editingCategory.id, updateData);
        
        setSuccessDialog({
          isOpen: true,
          title: 'Catégorie mise à jour',
          message: `La catégorie "${formData.name}" a été mise à jour avec succès.`
        });
      } else {
        await getCategoryService().createCategory(data);
        
        setSuccessDialog({
          isOpen: true,
          title: 'Catégorie créée',
          message: `La catégorie "${formData.name}" a été créée avec succès.`
        });
      }
      
      setShowCategoryModal(false);
      await loadCategories();
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setErrorDialog({
          isOpen: true,
          title: editingCategory ? 'Erreur de mise à jour' : 'Erreur de création',
          message: err instanceof Error ? err.message : `Impossible de ${editingCategory ? 'mettre à jour' : 'créer'} la catégorie`
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (category: Category) => {
    try {
      const newStatus = !category.is_active;
      await getCategoryService().updateCategory(category.id, {
        is_active: newStatus
      });
      
      setSuccessDialog({
        isOpen: true,
        title: 'Statut mis à jour',
        message: `La catégorie "${category.name}" est maintenant ${newStatus ? 'active' : 'inactive'}.`
      });
      
      await loadCategories();
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setErrorDialog({
          isOpen: true,
          title: 'Erreur de mise à jour',
          message: err instanceof Error ? err.message : 'Impossible de modifier le statut'
        });
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedCategories.length === 0) return;
    
    try {
      setLoading(true);
      await getCategoryService().bulkDeleteCategories(selectedCategories);
      
      setSuccessDialog({
        isOpen: true,
        title: 'Catégories supprimées',
        message: `${selectedCategories.length} catégorie(s) ont été supprimée(s) avec succès.`
      });
      
      setSelectedCategories([]);
      await loadCategories();
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setErrorDialog({
          isOpen: true,
          title: 'Erreur de suppression',
          message: err instanceof Error ? err.message : 'Impossible de supprimer les catégories'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    loadCategories();
  };

  const columns = [
    {
      key: 'icon',
      header: 'Icône',
      render: (_: any, category: Category) => (
        <div className="flex items-center gap-3">
          {renderIcon(getFrenchIconName(category.icon) || 'Panier', 'w-8 h-8 text-gray-600')}
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${category.color || 'from-orange-500 to-orange-600'} flex items-center justify-center`}>
            {renderIcon(getFrenchIconName(category.icon) || 'Panier', 'w-5 h-5 text-white')}
          </div>
        </div>
      )
    },
    {
      key: 'name',
      header: 'Nom',
      render: (_: any, category: Category) => (
        <div>
          <div className="font-medium text-gray-900">{category.name}</div>
          {category.slug && <div className="text-sm text-gray-500">/{category.slug}</div>}
        </div>
      )
    },
    {
      key: 'is_active',
      header: 'Statut',
      render: (_: any, category: Category) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          category.is_active 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {category.is_active ? 'Actif' : 'Inactif'}
        </span>
      )
    },
    {
      key: 'product_count',
      header: 'Produits',
      render: (_: any, category: Category) => (
        <span className="text-gray-600">
          {category.product_count || 0} produit(s)
        </span>
      )
    },
    {
      key: 'display_order',
      header: 'Ordre',
      render: (_: any, category: Category) => (
        <span className="text-gray-600">
          {category.display_order || 0}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_: any, category: Category) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEditCategory(category)}
            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Modifier"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleToggleStatus(category)}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              category.is_active 
                ? 'text-green-600 hover:bg-green-100' 
                : 'text-gray-400 hover:bg-gray-100'
            }`}
            title={category.is_active ? 'Désactiver' : 'Activer'}
          >
            <span className={`w-2 h-2 rounded-full ${
              category.is_active ? 'bg-green-500' : 'bg-gray-400'
            }`}></span>
          </button>
          <button
            onClick={() => handleDeleteClick(category.id, category.name)}
            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Supprimer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="text-red-500 text-xl font-medium mb-4">Accès refusé</div>
        <p className="text-gray-600">Vous n'avez pas les permissions pour accéder à cette page.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Catégories</h1>
              <p className="mt-1 text-sm text-gray-500">
                Gérez les catégories de produits de votre boutique
              </p>
            </div>
            <button
              onClick={handleCreateCategory}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              <span className="mr-2 text-lg font-bold">+</span>
              Nouvelle catégorie
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      {categoryStats && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-500">Total catégories</div>
              <div className="text-2xl font-bold text-gray-900">{categoryStats.total_categories}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-500">Catégories actives</div>
              <div className="text-2xl font-bold text-green-600">{categoryStats.active_categories}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-500">Catégories inactives</div>
              <div className="text-2xl font-bold text-red-600">{categoryStats.inactive_categories}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-500">Total produits</div>
              <div className="text-2xl font-bold text-blue-600">{categoryStats.total_products}</div>
            </div>
          </div>
        </div>
      )}

      {/* Search & Bulk Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <form onSubmit={handleSearch} className="flex-1 flex gap-4">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une catégorie..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
            >
              Rechercher
            </button>
          </form>
          
          {/* Bulk Actions */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (selectedCategories.length === categories.length) {
                  setSelectedCategories([]);
                } else {
                  setSelectedCategories(categories.map(c => c.id));
                }
              }}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 focus:outline-none"
            >
              {selectedCategories.length === categories.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </button>
            {selectedCategories.length > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none"
              >
                Supprimer ({selectedCategories.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AdminTable
          columns={columns}
          data={categories}
          loading={loading}
          selectable
          selectedItems={categories.filter(c => selectedCategories.includes(c.id))}
          onSelectionChange={(selected) => setSelectedCategories(selected.map((c: Category) => c.id))}
          emptyMessage="Aucune catégorie trouvée"
        />
        
        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <AdminPagination
            currentPage={pagination.page}
            totalPages={pagination.total_pages}
            onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
          />
        )}
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-medium text-gray-900">
                {editingCategory ? 'Modifier la catégorie' : 'Créer une catégorie'}
              </h2>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="text-gray-400 hover:text-gray-500 focus:outline-none"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {/* Name & Slug - Same row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom de la catégorie *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      const newName = e.target.value;
                      setFormData(prev => ({ ...prev, name: newName }));
                      // Générer automatiquement le slug si pas encore modifié manuellement
                      if (!slugManuallyModified) {
                        setFormData(prev => ({ ...prev, slug: generateSlug(newName) }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                    placeholder="Ex: Fruits & Légumes"
                    required
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Slug (URL) *
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                      /
                    </span>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, slug: e.target.value }));
                        setSlugManuallyModified(true);
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="fruits-legumes"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Icon Selection - Dépliable */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowIconPicker(!showIconPicker)}
                  className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-700">Icône *</span>
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${formData.color} flex items-center justify-center`}>
                      {renderIcon(formData.icon, 'w-5 h-5 text-white')}
                    </div>
                    <span className="text-sm text-gray-500">{formData.icon}</span>
                  </div>
                  <span className="text-gray-400">{showIconPicker ? '▲' : '▼'}</span>
                </button>
                
                {showIconPicker && (
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-md mt-2">
                    {iconOptions.map((option) => {
                      const IconComponent = iconComponents[option.value];
                      const isSelected = formData.icon === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            console.log('🎯 Icône sélectionnée:', option.value);
                            setFormData(prev => ({ ...prev, icon: option.value }));
                          }}
                          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-all ${
                            isSelected 
                              ? 'bg-orange-100 border-2 border-orange-500' 
                              : 'hover:bg-gray-100 border-2 border-transparent'
                          }`}
                          title={option.label}
                        >
                          <IconComponent className={`w-6 h-6 ${isSelected ? 'text-orange-600' : 'text-gray-600'}`} />
                          <span className="text-xs mt-1 text-gray-600 truncate w-full text-center">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Color Selection - Dépliable */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="w-full flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50 hover:bg-gray-100"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-700">Couleur *</span>
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${formData.color}`}></div>
                    <span className="text-sm text-gray-500">{formData.color.replace('from-', '').replace(' to-', ' / ')}</span>
                  </div>
                  <span className="text-gray-400">{showColorPicker ? '▲' : '▼'}</span>
                </button>
                
                {showColorPicker && (
                  <div className="grid grid-cols-5 gap-2 p-2 border border-gray-200 rounded-md mt-2">
                    {colorOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, color: option.value }))}
                        className={`h-10 rounded-lg bg-gradient-to-br ${option.value} ${
                          formData.color === option.value ? 'ring-2 ring-offset-2 ring-gray-400' : ''
                        }`}
                        title={option.name}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Is Active */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                  Catégorie visible sur la boutique
                </label>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
                >
                  {loading ? 'Enregistrement...' : (editingCategory ? 'Mettre à jour' : 'Créer la catégorie')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Confirmer la suppression"
        message={`Êtes-vous sûr de vouloir supprimer la catégorie "${deleteDialog.categoryName}" ? Cette action est irréversible et affectera tous les produits de cette catégorie.`}
        confirmText="Supprimer"
        cancelText="Annuler"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteDialog(prev => ({ ...prev, isOpen: false }))}
        variant="danger"
      />

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={successDialog.isOpen}
        title={successDialog.title}
        message={successDialog.message}
        onClose={() => setSuccessDialog(prev => ({ ...prev, isOpen: false }))}
      />

      {/* Error Dialog */}
      <ErrorDialog
        isOpen={errorDialog.isOpen}
        title={errorDialog.title}
        message={errorDialog.message}
        onClose={() => setErrorDialog(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
