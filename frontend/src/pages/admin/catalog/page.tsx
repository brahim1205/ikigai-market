
import { useState, useEffect } from 'react';
import { useAdminCheck } from 'lib/useAdminCheck';
import { useAuthStore } from 'store/useAuthStore';
import { AdminLoadingState, AdminPagination } from 'components/admin';
import CatalogMetrics from './components/CatalogMetrics';
import CatalogFilters, { type ViewMode } from './components/CatalogFilters';
import ProductList from './components/ProductList';
import { summarizeBulkResult, type BulkLabels } from './bulkResult';
import { ConfirmDialog, SuccessDialog, ErrorDialog } from 'components/ui/Modal';
import { useToast } from 'components/ui/Toast';
import ProductFormModal from './components/ProductFormModal';
import BulkCategoryModal from './components/BulkCategoryModal';
import {
  ALL_CATEGORIES,
  DEFAULT_FILTERS,
  filterAndSortProducts,
  type Category,
  type Product,
  type ProductFilters,
} from './types';
import { API_CONFIG } from '../../../lib/apiConfig';

// API utility functions
const API_BASE = API_CONFIG.BASE_URL;

export default function AdminCatalogPage() {
  const { isAdmin, loading } = useAdminCheck();
  const { addToast } = useToast();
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

  const openCreate = () => {
    if (dbCategories.length === 0 && !categoriesLoading) loadCategories();
    setEditingProduct(null);
    setShowProductModal(true);
  };

  const handleEditProduct = (product: Product) => {
    if (dbCategories.length === 0 && !categoriesLoading) loadCategories();
    setEditingProduct(product);
    setShowProductModal(true);
  };

  const closeProductModal = () => {
    setShowProductModal(false);
    setEditingProduct(null);
  };

  const handleProductSaved = async (message: string, warnings: string[]) => {
    closeProductModal();
    addToast(message, 'success');
    if (warnings.length > 0) {
      showFailure('Photos non enregistrées', `Le produit est enregistré, mais certaines photos ont échoué :\n${warnings.join('\n')}`);
    }
    await loadProducts();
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
      <div className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Catalogue</h1>
            <p className="mt-1 text-gray-500">Gérez votre inventaire et vos produits</p>
          </div>
        </div>
      </div>

      <CatalogMetrics products={products} />

      {/* Actions principales */}
      <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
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
              openCreate();
            }}
            className="px-6 py-3 bg-brand text-white rounded-full hover:bg-brand-hover transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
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
          key={editingProduct?.id ?? 'new'}
          product={editingProduct}
          categories={dbCategories}
          onClose={closeProductModal}
          onSaved={handleProductSaved}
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
