import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable, AdminPagination } from 'components/admin';
import { SuccessDialog, ConfirmDialog } from 'components/ui';
import { getCategoryService, type Category, type CategoryStats, type CreateCategoryRequest, type UpdateCategoryRequest, type CategoryFilters, ApiError } from '../../../services/categoryService';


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
    icon: 'ri-shopping-basket-line',
    color: 'from-orange-500 to-orange-600',
    image: null as File | null,
    imagePreview: '',
    parent_id: '',
    display_order: '0',
    is_active: true
  });

  const iconOptions = [
    'ri-shopping-basket-line',
    'ri-plant-line',
    'ri-cake-3-line',
    'ri-goblet-line',
    'ri-restaurant-line',
    'ri-cup-line',
    'ri-fridge-line',
    'ri-heart-pulse-line',
    'ri-apple-line',
    'ri-leaf-line',
    'ri-beer-line',
    'ri-bread-line'
  ];

  const colorOptions = [
    { name: 'Orange', value: 'from-orange-500 to-orange-600' },
    { name: 'Vert', value: 'from-green-500 to-green-600' },
    { name: 'Bleu', value: 'from-blue-500 to-blue-600' },
    { name: 'Rouge', value: 'from-red-500 to-red-600' },
    { name: 'Violet', value: 'from-purple-500 to-purple-600' },
    { name: 'Cyan', value: 'from-cyan-500 to-cyan-600' },
    { name: 'Indigo', value: 'from-indigo-500 to-indigo-600' },
    { name: 'Émeraude', value: 'from-emerald-500 to-emerald-600' },
    { name: 'Ambre', value: 'from-amber-500 to-amber-600' },
    { name: 'Rose', value: 'from-pink-500 to-pink-600' }
  ];

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'ADMIN') {
          alert('⛔ Accès refusé : Vous n\'êtes pas administrateur');
          navigate('/');
          return;
        }

        setIsAdmin(true);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        navigate('/');
      }
    };

    if (!authLoading) {
      checkAdmin();
    }
  }, [user, authLoading, navigate]);

  // Vérifier si les services sont initialisés
  useEffect(() => {
    try {
      getCategoryService();
      setServicesReady(true);
    } catch (error) {
      setServicesReady(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin && user && servicesReady) {
      loadCategories(1);
      loadCategoryStats();
    }
  }, [isAdmin, user, servicesReady]);

  const loadCategoryStats = async () => {
    try {
      // Vérifier que l'utilisateur est connecté et que les services sont prêts
      if (!user) {
        console.warn('Utilisateur non connecté, impossible de charger les statistiques');
        return;
      }

      if (!servicesReady) {
        console.warn('Services non initialisés, impossible de charger les statistiques');
        return;
      }

      const categoryService = getCategoryService();
      const stats = await categoryService.getCategoryStats();
      setCategoryStats(stats);
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
      if (!handleSessionExpired(err)) {
        // Ne pas afficher d'alerte pour les stats, juste logger
      }
    }
  };

  const loadCategories = async (page = pagination.page) => {
    try {
      setLoading(true);

      // Vérifier que l'utilisateur est connecté et que les services sont prêts
      if (!user) {
        console.warn('Utilisateur non connecté, impossible de charger les catégories');
        setCategories([]);
        return;
      }

      if (!servicesReady) {
        console.warn('Services non initialisés, impossible de charger les catégories');
        setCategories([]);
        return;
      }

      const categoryService = getCategoryService();
      const response = await categoryService.getCategories({
        page,
        limit: pagination.limit,
        include_deleted: false
      });
      setCategories(response.data);
      setPagination(response.pagination);
    } catch (err) {
      console.error('Erreur lors du chargement des catégories:', err);
      if (!handleSessionExpired(err)) {
        if (err instanceof ApiError) {
          alert(`Erreur : ${err.message}`);
        } else {
          alert('Erreur lors du chargement des catégories');
        }
      }
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'name' && typeof value === 'string') {
        updated.slug = generateSlug(value);
      }
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const categoryService = getCategoryService();
      const categoryData: CreateCategoryRequest | UpdateCategoryRequest = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description || undefined,
        icon: formData.icon,
        color: formData.color,
        parent_id: formData.parent_id ? parseInt(formData.parent_id) : undefined,
        display_order: parseInt(formData.display_order),
        is_active: formData.is_active
      };

      let result: Category;
      if (editingCategory) {
        // Mise à jour
        result = await categoryService.updateCategory(editingCategory.id, categoryData as UpdateCategoryRequest);
        setCategories(prev => prev.map(cat => cat.id === editingCategory.id ? result : cat));
        setSuccessDialog({
          isOpen: true,
          title: 'Succès',
          message: 'Catégorie mise à jour avec succès !'
        });
      } else {
        // Création
        result = await categoryService.createCategory(categoryData as CreateCategoryRequest);
        setCategories(prev => [...prev, result]);
        setSuccessDialog({
          isOpen: true,
          title: 'Succès',
          message: 'Catégorie créée avec succès !'
        });
      }

      // Upload de l'image si elle existe
      if (formData.image && result.id) {
        try {
          await categoryService.uploadCategoryImage(result.id, formData.image);
          // Recharger les catégories pour obtenir l'URL de l'image
          await loadCategories();
        } catch (imageError) {
          console.error('Erreur lors de l\'upload de l\'image:', imageError);
          alert('⚠️ Catégorie créée mais erreur lors de l\'upload de l\'image');
        }
      }

      // Recharger les statistiques après création/modification
      await loadCategoryStats();

      setShowCategoryModal(false);
      setEditingCategory(null);
      resetForm();
    } catch (err: any) {
      console.error('Erreur:', err);
      if (!handleSessionExpired(err)) {
        if (err instanceof ApiError) {
          if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
            const errorMessages = Object.values(err.fieldErrors).flat().join('\n');
            alert(`❌ Erreurs de validation :\n${errorMessages}`);
          } else {
            alert(`❌ Erreur : ${err.message}`);
          }
        } else {
          alert('❌ Erreur lors de la sauvegarde');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      icon: category.icon,
      color: category.color,
      image: null,
      imagePreview: category.image || '',
      parent_id: category.parent_id?.toString() || '',
      display_order: category.display_order.toString(),
      is_active: category.is_active
    });
    setShowCategoryModal(true);
  };

  const handleDelete = (id: number, name: string) => {
    setDeleteDialog({
      isOpen: true,
      categoryId: id,
      categoryName: name
    });
  };

  const confirmDelete = async () => {
    try {
      setLoading(true);
      const categoryService = getCategoryService();

      if (deleteDialog.categoryId === -1) {
        // Bulk delete
        const result = await categoryService.bulkDeleteCategories(selectedCategories);
        setSuccessDialog({
          isOpen: true,
          title: 'Succès',
          message: `${result.success_count} catégorie(s) supprimée(s) avec succès !${result.error_count > 0 ? ` ${result.error_count} erreur(s).` : ''}`
        });
        setSelectedCategories([]);
      } else {
        // Single delete
        await categoryService.deleteCategory(deleteDialog.categoryId);
        setCategories(prev => prev.filter(cat => cat.id !== deleteDialog.categoryId));
        setSuccessDialog({
          isOpen: true,
          title: 'Succès',
          message: 'Catégorie supprimée avec succès !'
        });
      }

      // Recharger les catégories et statistiques après suppression
      await loadCategories();
      await loadCategoryStats();
    } catch (err: any) {
      console.error('Erreur:', err);
      if (!handleSessionExpired(err)) {
        if (err instanceof ApiError) {
          alert(`❌ Erreur : ${err.message}`);
        } else {
          alert('❌ Erreur lors de la suppression');
        }
      }
    } finally {
      setLoading(false);
      setDeleteDialog({ isOpen: false, categoryId: 0, categoryName: '' });
    }
  };

  const toggleActive = async (category: Category) => {
    try {
      setLoading(true);
      const categoryService = getCategoryService();
      const updatedCategory = await categoryService.toggleCategoryStatus(category.id, !category.is_active);
      setCategories(prev => prev.map(cat =>
        cat.id === category.id ? updatedCategory : cat
      ));
      // Recharger les statistiques après changement de statut
      await loadCategoryStats();
    } catch (err: any) {
      console.error('Erreur:', err);
      if (err instanceof ApiError) {
        alert(`❌ Erreur : ${err.message}`);
      } else {
        alert('❌ Erreur lors du changement de statut');
      }
    } finally {
      setLoading(false);
    }
  };

  // Gestion des sélections en lot
  const toggleSelectCategory = (id: number) => {
    setSelectedCategories(prev =>
      prev.includes(id) ? prev.filter(catId => catId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedCategories.length === filteredCategories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(filteredCategories.map(cat => cat.id));
    }
  };

  // Actions en lot
  const handleBulkActivate = async () => {
    if (selectedCategories.length === 0) return;
    try {
      setLoading(true);
      const categoryService = getCategoryService();
      const result = await categoryService.bulkActivateCategories(selectedCategories);
      setSuccessDialog({
        isOpen: true,
        title: 'Succès',
        message: `${result.success_count} catégorie(s) activée(s) avec succès !${result.error_count > 0 ? ` ${result.error_count} erreur(s).` : ''}`
      });
      // Recharger les catégories et statistiques pour refléter les changements
      await loadCategories();
      await loadCategoryStats();
      setSelectedCategories([]);
    } catch (err: any) {
      console.error('Erreur:', err);
      if (err instanceof ApiError) {
        alert(`❌ Erreur : ${err.message}`);
      } else {
        alert('❌ Erreur lors de l\'activation en lot');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDeactivate = async () => {
    if (selectedCategories.length === 0) return;
    try {
      setLoading(true);
      const categoryService = getCategoryService();
      const result = await categoryService.bulkDeactivateCategories(selectedCategories);
      setSuccessDialog({
        isOpen: true,
        title: 'Succès',
        message: `${result.success_count} catégorie(s) désactivée(s) avec succès !${result.error_count > 0 ? ` ${result.error_count} erreur(s).` : ''}`
      });
      // Recharger les catégories et statistiques pour refléter les changements
      await loadCategories();
      await loadCategoryStats();
      setSelectedCategories([]);
    } catch (err: any) {
      console.error('Erreur:', err);
      if (err instanceof ApiError) {
        alert(`❌ Erreur : ${err.message}`);
      } else {
        alert('❌ Erreur lors de la désactivation en lot');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = () => {
    if (selectedCategories.length === 0) return;
    setDeleteDialog({
      isOpen: true,
      categoryId: -1, // Special value for bulk delete
      categoryName: `${selectedCategories.length} catégorie(s)`
    });
  };

  const confirmBulkDelete = async () => {
    try {
      setLoading(true);
      const categoryService = getCategoryService();
      const result = await categoryService.bulkDeleteCategories(selectedCategories);
      setSuccessDialog({
        isOpen: true,
        title: 'Succès',
        message: `${result.success_count} catégorie(s) supprimée(s) avec succès !${result.error_count > 0 ? ` ${result.error_count} erreur(s).` : ''}`
      });
      // Recharger les catégories et statistiques pour refléter les changements
      await loadCategories();
      await loadCategoryStats();
      setSelectedCategories([]);
    } catch (err: any) {
      console.error('Erreur:', err);
      if (!handleSessionExpired(err)) {
        if (err instanceof ApiError) {
          alert(`❌ Erreur : ${err.message}`);
        } else {
          alert('❌ Erreur lors de la suppression en lot');
        }
      }
    } finally {
      setLoading(false);
      setDeleteDialog({ isOpen: false, categoryId: 0, categoryName: '' });
    }
  };


  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        image: file,
        imagePreview: URL.createObjectURL(file)
      }));
    }
  };

  const resetForm = () => {
    // Clean up object URL to prevent memory leaks
    if (formData.imagePreview && formData.imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(formData.imagePreview);
    }

    setFormData({
      name: '',
      slug: '',
      description: '',
      icon: 'ri-shopping-basket-line',
      color: 'from-orange-500 to-orange-600',
      image: null,
      imagePreview: '',
      parent_id: '',
      display_order: '0',
      is_active: true
    });
  };

  const handlePageChange = (page: number) => {
    setSelectedCategories([]);
    loadCategories(page);
  };

  const filteredCategories = (categories || []).filter(category =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    category.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Section de bienvenue */}
      <div className="bg-gradient-to-r from-[#FE7C04] to-[#E56D03] rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Catégories 🏷️</h1>
            <p className="text-orange-100 text-lg">Organisez vos produits par catégories</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-folder-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
           <div className="flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-gray-600">Total catégories</p>
               <p className="text-2xl font-bold text-gray-900">{categoryStats?.total_categories || (categories || []).length}</p>
             </div>
             <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
               <i className="ri-folder-line text-2xl text-blue-600"></i>
             </div>
           </div>
         </div>

         <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
           <div className="flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-gray-600">Catégories actives</p>
               <p className="text-2xl font-bold text-gray-900">
                 {categoryStats?.active_categories || (categories || []).filter(c => c.is_active).length}
               </p>
             </div>
             <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
               <i className="ri-check-line text-2xl text-green-600"></i>
             </div>
           </div>
         </div>

         <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
           <div className="flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-gray-600">Total produits</p>
               <p className="text-2xl font-bold text-gray-900">
                 {categoryStats?.total_products || (categories ? categories.reduce((sum, c) => sum + (c.product_count || 0), 0) : 0)}
               </p>
             </div>
             <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
               <i className="ri-shopping-bag-line text-2xl text-purple-600"></i>
             </div>
           </div>
         </div>

         <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
           <div className="flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-gray-600">Moyenne produits/cat</p>
               <p className="text-2xl font-bold text-gray-900">
                 {categoryStats?.average_products_per_category || ((categories || []).length > 0 ? Math.round((categories || []).reduce((sum, c) => sum + (c.product_count || 0), 0) / (categories || []).length) : 0)}
               </p>
             </div>
             <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
               <i className="ri-bar-chart-line text-2xl text-orange-600"></i>
             </div>
           </div>
         </div>
      </div>

      {/* Actions principales */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {filteredCategories.length} catégorie(s) • {selectedCategories.length} sélectionnée(s)
            </span>
            {/* Actions en lot */}
            {selectedCategories.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <button
                    onClick={handleBulkActivate}
                    className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 transition-colors"
                  >
                    Activer
                  </button>
                  <button
                    onClick={handleBulkDeactivate}
                    className="px-3 py-1 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600 transition-colors"
                  >
                    Désactiver
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 transition-colors"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              setEditingCategory(null);
              resetForm();
              setShowCategoryModal(true);
            }}
            className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
          >
            <i className="ri-add-line text-lg"></i>
            Nouvelle catégorie
          </button>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="relative flex-1">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              type="text"
              placeholder="Rechercher par nom ou slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Table des catégories */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {filteredCategories.length === 0 ? (
          <div className="p-12 text-center">
            <i className="ri-folder-line text-6xl text-gray-300 mb-4"></i>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune catégorie trouvée</h3>
            <p className="text-gray-600 mb-6">Créez votre première catégorie pour organiser vos produits</p>
            <button
              onClick={() => setShowCategoryModal(true)}
              className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
            >
              <i className="ri-add-line"></i>
              Créer une catégorie
            </button>
          </div>
        ) : (
          <AdminTable
            columns={[
              { key: 'select', header: '', render: (_: any, item: any) => (
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(item.id)}
                  onChange={() => toggleSelectCategory(item.id)}
                  className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                />
              )},
              { key: 'image', header: 'Image', render: (_: any, item: any) => (
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-8 h-8 bg-gradient-to-br ${item.color} rounded-lg flex items-center justify-center`}>
                      <i className={`${item.icon} text-sm text-white`}></i>
                    </div>
                  )}
                </div>
              )},
              { key: 'name', header: 'Nom', render: (_: any, item: any) => (
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 bg-gradient-to-br ${item.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    <i className={`${item.icon} text-lg text-white`}></i>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-800">{item.name}</div>
                    <div className="text-xs text-gray-500">/{item.slug}</div>
                  </div>
                </div>
              )},
              { key: 'description', header: 'Description' },
              { key: 'product_count', header: 'Produits', render: (_: any, item: any) => (
                <div className="flex items-center gap-2">
                  <i className="ri-shopping-bag-line text-gray-400 text-sm"></i>
                  <span className="text-sm text-gray-600">{item.product_count || 0}</span>
                </div>
              )},
              { key: 'display_order', header: 'Ordre' },
              { key: 'status', header: 'Statut', render: (_: any, item: any) => (
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.is_active
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {item.is_active ? 'Active' : 'Inactive'}
                </span>
              )},
              { key: 'actions', header: '', render: (_: any, item: any) => (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-blue-100 text-blue-600 rounded transition-colors cursor-pointer"
                    title="Modifier la catégorie"
                  >
                    <i className="ri-edit-line"></i>
                  </button>
                  <button
                    onClick={() => toggleActive(item)}
                    className={`w-8 h-8 flex items-center justify-center rounded transition-colors cursor-pointer ${
                      item.is_active
                        ? 'hover:bg-yellow-100 text-yellow-600'
                        : 'hover:bg-green-100 text-green-600'
                    }`}
                    title={item.is_active ? 'Désactiver' : 'Activer'}
                  >
                    <i className={item.is_active ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.name)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-red-100 text-red-600 rounded transition-colors cursor-pointer"
                    title="Supprimer"
                  >
                    <i className="ri-delete-bin-line"></i>
                  </button>
                </div>
              )}
            ]}
            data={filteredCategories}
          />
        )}
      </div>

      {/* Pagination */}
      <AdminPagination
        currentPage={pagination.page}
        totalPages={pagination.total_pages}
        totalItems={pagination.total}
        itemsPerPage={pagination.limit}
        onPageChange={handlePageChange}
      />

      {/* Modal Catégorie */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 overflow-y-auto py-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full p-6 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FE7C04] rounded-lg flex items-center justify-center">
                  <i className="ri-folder-line text-white text-xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">
                  {editingCategory ? 'Modifier la catégorie' : 'Créer une catégorie'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  setEditingCategory(null);
                  resetForm();
                }}
                className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Informations de base */}
                <div className="md:col-span-2">
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <i className="ri-information-line text-[#FE7C04]"></i>
                      Informations de base
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                          <i className="ri-price-tag-3-line text-gray-500"></i>
                          Nom de la catégorie *
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Fruits & Légumes"
                          value={formData.name}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                          <i className="ri-link-line text-gray-500"></i>
                          Slug (URL) *
                        </label>
                        <input
                          type="text"
                          placeholder="fruits-legumes"
                          value={formData.slug}
                          onChange={(e) => handleInputChange('slug', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">Généré automatiquement depuis le nom</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <i className="ri-file-text-line text-gray-500"></i>
                    Description de la catégorie
                  </label>
                  <textarea
                    placeholder="Décrivez le contenu de cette catégorie, ses avantages, les produits qu'elle contient..."
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>

                {/* Apparence */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <i className="ri-palette-line text-blue-600"></i>
                    Apparence
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Icône *</label>
                      <select
                        value={formData.icon}
                        onChange={(e) => handleInputChange('icon', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                        required
                      >
                        {iconOptions.map(icon => (
                          <option key={icon} value={icon}>
                            {icon.replace('ri-', '').replace('-line', '')}
                          </option>
                        ))}
                      </select>
                      <div className="mt-3 flex items-center gap-3">
                        <div className={`w-12 h-12 bg-gradient-to-br ${formData.color} rounded-lg flex items-center justify-center`}>
                          <i className={`${formData.icon} text-2xl text-white`}></i>
                        </div>
                        <span className="text-sm text-gray-600">Aperçu de l'icône</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Couleur *</label>
                      <select
                        value={formData.color}
                        onChange={(e) => handleInputChange('color', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                        required
                      >
                        {colorOptions.map(color => (
                          <option key={color.value} value={color.value}>
                            {color.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Organisation */}
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <i className="ri-folder-line text-green-600"></i>
                    Organisation
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie parente</label>
                      <select
                        value={formData.parent_id}
                        onChange={(e) => handleInputChange('parent_id', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                      >
                        <option value="">Aucune (catégorie principale)</option>
                        {(categories || [])
                          .filter(cat => !editingCategory || cat.id !== editingCategory.id)
                          .map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Ordre d'affichage</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={formData.display_order}
                        onChange={(e) => handleInputChange('display_order', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Image */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                    <i className="ri-image-line text-gray-500"></i>
                    Image de la catégorie (optionnel)
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-[#FE7C04] transition-colors">
                    <div className="text-center">
                      <i className="ri-camera-line text-4xl text-gray-400 mb-4"></i>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">Glissez-déposez une image ici ou</p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                          id="category-image"
                        />
                        <label
                          htmlFor="category-image"
                          className="inline-block px-4 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors cursor-pointer text-sm font-medium"
                        >
                          Parcourir les fichiers
                        </label>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Formats acceptés: JPG, PNG, GIF. Taille maximale: 2MB.</p>
                    </div>
                    {formData.imagePreview && (
                      <div className="mt-4 flex justify-center">
                        <div className="relative">
                          <img
                            src={formData.imagePreview}
                            alt="Aperçu"
                            className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (formData.imagePreview && formData.imagePreview.startsWith('blob:')) {
                                URL.revokeObjectURL(formData.imagePreview);
                              }
                              setFormData(prev => ({ ...prev, imagePreview: '', image: null }));
                            }}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                          >
                            <i className="ri-close-line text-xs"></i>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Statut */}
                <div className="md:col-span-2">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={(e) => handleInputChange('is_active', e.target.checked)}
                        className="w-5 h-5 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                      />
                      <div className="flex items-center gap-2">
                        <i className="ri-eye-line text-gray-500"></i>
                        <span className="text-sm font-medium text-gray-700">Catégorie visible sur la boutique</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowCategoryModal(false);
                    setEditingCategory(null);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <i className="ri-close-line"></i>
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <i className="ri-loader-4-line animate-spin"></i>
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <i className="ri-save-line"></i>
                      {editingCategory ? 'Mettre à jour' : 'Créer la catégorie'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={successDialog.isOpen}
        onClose={() => setSuccessDialog({ ...successDialog, isOpen: false })}
        title={successDialog.title}
        message={successDialog.message}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, categoryId: 0, categoryName: '' })}
        onConfirm={confirmDelete}
        title="Confirmer la suppression"
        message={`Êtes-vous sûr de vouloir supprimer ${deleteDialog.categoryName} ? Les produits associés ne seront pas supprimés.`}
        variant="danger"
        loading={loading}
      />
    </div>
  );
}