
import { useState, useEffect } from 'react';
import { useAdminCheck } from 'lib/useAdminCheck';
import { useAuthStore } from 'store/useAuthStore';
import { AdminLoadingState, AdminPagination } from 'components/admin';
import CatalogMetrics from './components/CatalogMetrics';
import CatalogFilters, { type ViewMode } from './components/CatalogFilters';
import ProductList from './components/ProductList';
import { summarizeBulkResult, type BulkLabels } from './bulkResult';
import { ConfirmDialog, SuccessDialog, ErrorDialog } from 'components/ui/Modal';
import ProductFormModal from './components/ProductFormModal';
import BulkCategoryModal from './components/BulkCategoryModal';
import {
  ALL_CATEGORIES,
  DEFAULT_FILTERS,
  EMPTY_PRODUCT_FORM,
  encodeVariantOptions,
  filterAndSortProducts,
  parseVariantOptions,
  type Category,
  type Product,
  type ProductFormData,
  type ProductFilters,
  type ProductFormValue,
} from './types';
import { API_CONFIG } from '../../../lib/apiConfig';

// API utility functions
const API_BASE = API_CONFIG.BASE_URL;

export default function AdminCatalogPage() {
  const { isAdmin, loading } = useAdminCheck();
  const [productsLoading, setProductsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);

  // États des filtres avancés
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const updateFilters = (patch: Partial<ProductFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // États pour les dialogues
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {});
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');

  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [successTitle, setSuccessTitle] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  const [productFormData, setProductFormData] = useState<ProductFormData>(EMPTY_PRODUCT_FORM);

  // API utility function inside component
  const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const token = useAuthStore.getState().accessToken;
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
      // Error silently ignored;
      throw new Error(error.message || `Erreur ${response.status}`);
    }

    const data = await response.json();
    // Debug log
    return data;
  };

  // Charger les catégories et les produits
  useEffect(() => {
    // Debug log
    if (isAdmin) {
      // Debug log
      loadCategories();
      loadProducts();
    } else {
      // Debug log
    }
  }, [isAdmin]);

  const loadCategories = async () => {
    // Debug log
    try {
      setCategoriesLoading(true);
      const response = await apiRequest('/categories');
      setDbCategories(response.data || []);
    } catch (err) {
      // Error silently ignored
      // Fallback to empty array if API fails
      setDbCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const loadProducts = async () => {
    // Charge toutes les pages (le backend plafonne à 100 produits par page) :
    // le filtrage, le tri et la pagination se font ensuite côté client.
    try {
      const all: Product[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const response = await apiRequest(`/products?page=${page}&limit=100`);
        all.push(...(response.data || []));
        totalPages = response.pagination?.total_pages ?? 1;
        page += 1;
      } while (page <= totalPages && page <= 50);
      setProducts(all);
    } catch (err) {
      console.error('Erreur chargement produits:', err);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  // Dialogues de résultat
  const showSuccess = (title: string, message: string) => {
    setSuccessTitle(title);
    setSuccessMessage(message);
    setShowSuccessDialog(true);
  };

  const showFailure = (title: string, message: string) => {
    setErrorTitle(title);
    setErrorMessage(message);
    setShowErrorDialog(true);
  };

  /**
   * Exécute une opération groupée, affiche le résultat et applique
   * localement la modification aux produits traités avec succès.
   */
  const runBulk = async (
    endpoint: string,
    body: Record<string, unknown>,
    labels: BulkLabels,
    applyLocally: (successfulIds: number[]) => void,
    successMessage?: string
  ) => {
    try {
      const response = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) });
      const summary = summarizeBulkResult(response.data, labels);
      if (summary.ok) {
        showSuccess(summary.title, successMessage ?? summary.message);
      } else {
        showFailure(summary.title, summary.message);
      }
      if (summary.successfulIds.length > 0) applyLocally(summary.successfulIds);
      setSelectedProducts([]);
    } catch (err) {
      showFailure(`Erreur : ${labels.action.toLowerCase()}`, err instanceof Error ? err.message : 'Une erreur est survenue.');
    }
  };

  const patchProducts = (ids: number[], patch: Partial<Product>) =>
    setProducts((prev) => prev.map((p) => (ids.includes(p.id) ? { ...p, ...patch } : p)));

  const handleBulkActivate = () =>
    selectedProducts.length > 0 &&
    runBulk('/products/bulk/activate', { product_ids: selectedProducts },
      { action: 'Activation', done: 'activé(s)', could: 'être activés' },
      (ids) => patchProducts(ids, { is_active: true }));

  const handleBulkDeactivate = () =>
    selectedProducts.length > 0 &&
    runBulk('/products/bulk/deactivate', { product_ids: selectedProducts },
      { action: 'Désactivation', done: 'désactivé(s)', could: 'être désactivés' },
      (ids) => patchProducts(ids, { is_active: false }));

  const STOCK_LABELS: BulkLabels = { action: 'Mise à jour du stock', done: 'marqué(s) en rupture', could: 'être mis à jour' };

  const markProductOutOfStock = (product: Product) =>
    product.stock > 0 &&
    runBulk('/products/bulk/update-stock', { product_ids: [product.id], stock: 0 }, STOCK_LABELS,
      (ids) => patchProducts(ids, { stock: 0 }),
      'Le produit est maintenant marqué en rupture de stock.');

  const handleBulkMarkOutOfStock = () =>
    selectedProducts.length > 0 &&
    runBulk('/products/bulk/update-stock', { product_ids: selectedProducts, stock: 0 }, STOCK_LABELS,
      (ids) => patchProducts(ids, { stock: 0 }));

  const toggleProductActive = async (product: Product) => {
    try {
      await apiRequest(`/products/${product.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !product.is_active }),
      });
      patchProducts([product.id], { is_active: !product.is_active });
      showSuccess('Modification réussie', `Le produit a été ${!product.is_active ? 'activé' : 'désactivé'} avec succès.`);
    } catch (err) {
      showFailure('Erreur de modification', err instanceof Error ? err.message : 'Une erreur est survenue.');
    }
  };

  const handleBulkDelete = () => {
    if (selectedProducts.length === 0) return;
    setConfirmTitle('Confirmer la suppression');
    setConfirmMessage(`Êtes-vous sûr de vouloir supprimer ${selectedProducts.length} produit(s) ? Cette action est irréversible.`);
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);
      await runBulk('/products/bulk/delete', { product_ids: selectedProducts },
        { action: 'Suppression', done: 'supprimé(s)', could: 'être supprimés' },
        (ids) => setProducts((prev) => prev.filter((p) => !ids.includes(p.id))));
    });
    setShowConfirmDialog(true);
  };

  const handleBulkChangeCategory = async () => {
    if (selectedProducts.length === 0) return;
    setSelectedCategoryId('');
    setShowCategoryModal(true);
  };

  const confirmBulkChangeCategory = async () => {
    if (!selectedCategoryId) return;
    setShowCategoryModal(false);
    const categoryId = Number.parseInt(selectedCategoryId);

    try {
      await apiRequest('/products/bulk/change-category', {
        method: 'POST',
        body: JSON.stringify({ product_ids: selectedProducts, category_id: categoryId }),
      });
      patchProducts(selectedProducts, { category_id: categoryId });
      showSuccess('Modification réussie', 'La catégorie des produits a été mise à jour avec succès.');
      setSelectedProducts([]);
    } catch (err) {
      showFailure(
        'Erreur de modification',
        err instanceof Error ? err.message : "Une erreur s'est produite lors de la modification de la catégorie."
      );
    }
  };

  const handleProductInputChange = (field: keyof ProductFormData, value: ProductFormValue) => {
    setProductFormData(prev => ({ ...prev, [field]: value }));
  };

  const closeProductModal = () => {
    setShowProductModal(false);
    setEditingProduct(null);
    resetProductForm();
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductsLoading(true);

    try {
      // DEBUG: Log form data
      console.log('[DEBUG] Product form data:', JSON.stringify(productFormData, null, 2));
      if (editingProduct) {
        // Update existing product - use JSON
        // Fonction pour parser les nombres au format français (virgule comme séparateur décimal)
        const parseFrenchNumber = (value: string | number | undefined): number | undefined => {
          if (value === undefined || value === null || value === '') return undefined;
          if (typeof value === 'number') return value;
          // Remplacer la virgule par un point pour supporter le format français
          const normalized = value.toString().replace(',', '.');
          const parsed = Number.parseFloat(normalized);
          return isNaN(parsed) ? undefined : parsed;
        };
        
        const productData: Record<string, unknown> = {
          name: productFormData.name,
          description: productFormData.description || undefined,
          price: parseFrenchNumber(productFormData.price),
          original_price:
            productFormData.original_price === ''
              ? null
              : parseFrenchNumber(productFormData.original_price),
          discount:
            productFormData.discount === ''
              ? null
              : parseFrenchNumber(productFormData.discount),
          category_id: productFormData.category_id ? Number.parseInt(productFormData.category_id) : undefined,
          unit: productFormData.unit.trim(),
          stock: Number.parseInt(productFormData.stock),
          is_active: productFormData.is_active,
          is_featured: productFormData.is_featured,
          has_variants: productFormData.hasVariants
        };
        
        productData.colors = encodeVariantOptions(productFormData.colors);
        productData.sizes = encodeVariantOptions(productFormData.sizes);
        productData.weights = encodeVariantOptions(productFormData.weights);

        await apiRequest(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(productData),
        });
        setSuccessTitle('Produit mis à jour');
        setSuccessMessage('Le produit a été mis à jour avec succès.');
        setShowSuccessDialog(true);
      } else {
        // Create new product - use FormData for images
        
        // Validate category_id - must be a number, not a string name
        if (productFormData.category_id && isNaN(Number(productFormData.category_id))) {
          throw new Error('Catégorie invalide. Veuillez sélectionner une catégorie dans la liste déroulante.');
        }
        
        const formData = new FormData();
        formData.append('name', productFormData.name);
        if (productFormData.description) formData.append('description', productFormData.description);
        formData.append('price', productFormData.price);
        if (productFormData.original_price) formData.append('original_price', productFormData.original_price);
        if (productFormData.discount) formData.append('discount', productFormData.discount);
        if (productFormData.category_id) {
          // Validate that category_id is a number, not a string name
          const catId = productFormData.category_id;
          if (isNaN(Number(catId))) {
            console.error('[DEBUG] Invalid category_id - is not a number:', catId);
            throw new Error('ID de catégorie invalide. Veuillez sélectionner une catégorie dans la liste.');
          }
          formData.append('category_id', catId);
        }
        formData.append('unit', productFormData.unit.trim());
        formData.append('stock', productFormData.stock);
        formData.append('is_active', productFormData.is_active.toString());
        formData.append('is_featured', productFormData.is_featured.toString());
        
        // Add variant options
        formData.append('has_variants', productFormData.hasVariants.toString());
        if (productFormData.colors.length > 0) {
          formData.append('colors', JSON.stringify(productFormData.colors));
        }
        if (productFormData.sizes.length > 0) {
          formData.append('sizes', JSON.stringify(productFormData.sizes));
        }
        if (productFormData.weights.length > 0) {
          formData.append('weights', JSON.stringify(productFormData.weights));
        }

        // DEBUG: Log FormData entries
        console.log('[DEBUG] FormData entries:');
        for (const [key, value] of formData.entries()) {
          console.log(`  ${key}:`, value);
        }

        // Add images
        productFormData.images.forEach((file) => {
          if (file) {
            formData.append('images', file);
          }
        });

        const token = useAuthStore.getState().accessToken;
        const response = await fetch(`${API_BASE}/products`, {
          method: 'POST',
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          body: formData,
        });

        // DEBUG: Log response status and body
        console.log('[DEBUG] Response status:', response.status);
        const responseData = await response.json().catch(() => ({}));
        console.log('[DEBUG] Response data full:', JSON.stringify(responseData, null, 2));

        if (!response.ok) {
          const error = responseData?.error || responseData || { message: 'Erreur réseau', details: {} };
          // DEBUG: Log full error
          console.log('[DEBUG] Error response:', error);
          
          // Format error message for display
          let errorMessage = error.message || error?.error?.message || `Erreur ${response.status}`;
          if (error.details && typeof error.details === 'object') {
            const detailsList = Object.entries(error.details)
              .map(([field, msgs]) => `${field}: ${(msgs as string[]).join(', ')}`)
              .join('\n');
            errorMessage = `${errorMessage}\n\n${detailsList}`;
          }
          
          throw new Error(errorMessage);
        }

        setSuccessTitle('Produit créé');
        setSuccessMessage('Le produit a été créé avec succès.');
        setShowSuccessDialog(true);
      }

      // Refresh products list
      await loadProducts();

      setShowProductModal(false);
      setEditingProduct(null);
      resetProductForm();
    } catch (err: any) {
      // Error silently ignored;
      console.error('[DEBUG] Caught error:', err);
      const errorDetails = err?.details ? JSON.stringify(err.details, null, 2) : '';
      let fullMessage = err.message || 'Une erreur s\'est produite lors de l\'enregistrement.';
      
      // Check if error message already contains details
      if (!fullMessage.includes('\n\n') && errorDetails) {
        fullMessage += '\n\n' + errorDetails;
      }
      
      setErrorTitle('Erreur d\'enregistrement');
      setErrorMessage(fullMessage);
      setShowErrorDialog(true);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      original_price: product.original_price?.toString() || '',
      discount: product.discount?.toString() || '',
      images: [],
      imagePreviews: [product.image],
      category_id: product.category_id?.toString() || '',
      unit: product.unit,
      stock: product.stock.toString(),
      is_active: product.is_active,
      is_featured: product.is_featured || false,
      // Charger les variantes existantes
      colors: parseVariantOptions(product.colors),
      sizes: parseVariantOptions(product.sizes),
      weights: parseVariantOptions(product.weights),
      variants: product.variants || [],
      hasVariants: !!(product.variants && product.variants.length > 0) || parseVariantOptions(product.colors).length > 0 || parseVariantOptions(product.sizes).length > 0 || parseVariantOptions(product.weights).length > 0
    });
    openProductModal();
  };

  const openProductModal = () => {
    // Ensure categories are loaded when opening the modal
    if (dbCategories.length === 0 && !categoriesLoading) {
      loadCategories();
    }
    setShowProductModal(true);
  };


  const resetProductForm = () => {
    // Clean up object URLs to prevent memory leaks
    productFormData.imagePreviews.forEach(preview => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    });

    setProductFormData(EMPTY_PRODUCT_FORM);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (file) {
      const newImages = [...productFormData.images];
      const newPreviews = [...productFormData.imagePreviews];

      // Clean up previous blob URL if exists
      if (newPreviews[index] && newPreviews[index].startsWith('blob:')) {
        URL.revokeObjectURL(newPreviews[index]);
      }

      newImages[index] = file;
      newPreviews[index] = URL.createObjectURL(file);

      setProductFormData(prev => ({
        ...prev,
        images: newImages,
        imagePreviews: newPreviews
      }));
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...productFormData.images];
    const newPreviews = [...productFormData.imagePreviews];

    // Clean up blob URL
    if (newPreviews[index] && newPreviews[index].startsWith('blob:')) {
      URL.revokeObjectURL(newPreviews[index]);
    }

    newImages[index] = null as any;
    newPreviews[index] = '';

    setProductFormData(prev => ({
      ...prev,
      images: newImages,
      imagePreviews: newPreviews
    }));
  };

  // Gestion des sélections
  const toggleSelectProduct = (id: number) => {
    setSelectedProducts(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };


  // Filtrage et tri des produits
  const filteredProducts = filterAndSortProducts(products, dbCategories, filters);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Options pour les filtres
  const filterCategories = [ALL_CATEGORIES, ...dbCategories.map((cat) => cat.name)];

  if (loading) {
    return <AdminLoadingState message="Chargement du catalogue..." />;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Section de bienvenue */}
      <div className="bg-gradient-to-r from-brand to-brand-hover rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Catalogue</h1>
            <p className="text-orange-100 text-lg">Gérez votre inventaire et vos produits</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-shopping-bag-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      <CatalogMetrics products={products} />

      {/* Actions principales */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {filteredProducts.length} produit(s) • {selectedProducts.length} sélectionné(s)
            </span>
            {filteredProducts.length > 0 && (
              <button
                onClick={() => {
                  if (selectedProducts.length === filteredProducts.length) {
                    setSelectedProducts([]);
                  } else {
                    setSelectedProducts(filteredProducts.map(p => p.id));
                  }
                }}
                className="text-sm text-orange-600 hover:text-orange-700 underline"
              >
                {selectedProducts.length === filteredProducts.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>
            )}
          </div>
          <button
            onClick={() => {
              setEditingProduct(null);
              resetProductForm();
              openProductModal();
            }}
            className="px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
          >
            <i className="ri-add-line text-lg"></i> Nouvel article
          </button>
        </div>
      </div>

      <CatalogFilters
        filters={filters}
        categoryNames={filterCategories}
        onChange={updateFilters}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        selectedCount={selectedProducts.length}
        bulk={{
          activate: handleBulkActivate,
          deactivate: handleBulkDeactivate,
          changeCategory: handleBulkChangeCategory,
          markOutOfStock: handleBulkMarkOutOfStock,
          remove: handleBulkDelete,
        }}
      />

      <ProductList
        loading={productsLoading}
        products={paginatedProducts}
        categories={dbCategories}
        viewMode={viewMode}
        selected={selectedProducts}
        onToggleSelect={toggleSelectProduct}
        onToggleActive={toggleProductActive}
        onEdit={handleEditProduct}
        onMarkOutOfStock={markProductOutOfStock}
        onResetFilters={() => setFilters(DEFAULT_FILTERS)}
      />

      {totalPages > 1 && (
        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredProducts.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Modal Produit */}
      {showProductModal && (
        <ProductFormModal
          isEditing={!!editingProduct}
          formData={productFormData}
          categories={dbCategories}
          categoriesLoading={categoriesLoading}
          saving={productsLoading}
          onChange={handleProductInputChange}
          onSubmit={handleProductSubmit}
          onClose={closeProductModal}
          onImageChange={handleImageChange}
          onRemoveImage={removeImage}
        />
      )}

      {/* Dialogues */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={confirmAction}
        title={confirmTitle}
        message={confirmMessage}
        variant="danger"
        confirmText="Confirmer"
        cancelText="Annuler"
      />

      <SuccessDialog
        isOpen={showSuccessDialog}
        onClose={() => setShowSuccessDialog(false)}
        title={successTitle}
        message={successMessage}
      />

      <ErrorDialog
        isOpen={showErrorDialog}
        onClose={() => setShowErrorDialog(false)}
        title={errorTitle}
        message={errorMessage}
      />

      {/* Modal de sélection de catégorie */}
      {showCategoryModal && (
        <BulkCategoryModal
          selectedCount={selectedProducts.length}
          categories={dbCategories}
          categoriesLoading={categoriesLoading}
          value={selectedCategoryId}
          onValueChange={setSelectedCategoryId}
          onConfirm={confirmBulkChangeCategory}
          onClose={() => setShowCategoryModal(false)}
        />
      )}
    </div>
  );
}
