import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable, AdminPagination } from 'components/admin';
import { SuccessDialog, ConfirmDialog, ErrorDialog } from 'components/ui';
import { getCategoryService, type Category, type CategoryStats, type CreateCategoryRequest, type UpdateCategoryRequest, type CategoryFilters, ApiError } from '../../../services/categoryService';
import { Edit, Trash2 } from 'lucide-react';
import CategoryFormModal from './components/CategoryFormModal';
import { generateSlug, getFrenchIconName, renderIcon, type CategoryFormData } from './categoryOptions';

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

  const [formData, setFormData] = useState<CategoryFormData>({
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

      {showCategoryModal && (
        <CategoryFormModal
          isEditing={!!editingCategory}
          formData={formData}
          setFormData={setFormData}
          slugManuallyModified={slugManuallyModified}
          onSlugEdited={() => setSlugManuallyModified(true)}
          saving={loading}
          onSubmit={handleSubmit}
          onClose={() => setShowCategoryModal(false)}
        />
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
