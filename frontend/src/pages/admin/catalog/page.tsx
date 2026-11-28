
import { useState, useEffect } from 'react';
import { useAdminCheck } from 'lib/useAdminCheck';
import { useAuthStore } from 'store/useAuthStore';
import { AdminLoadingState, AdminTable } from 'components/admin';
import Modal, { ConfirmDialog, SuccessDialog, ErrorDialog } from 'components/ui/Modal';
import { API_CONFIG } from '../../../lib/apiConfig';

// API utility functions
const API_BASE = API_CONFIG.BASE_URL;

interface ProductVariant {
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

interface Product {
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

interface Category {
  id: number;
  name: string;
  slug?: string;
  is_active?: boolean;
  display_order?: number;
  product_count?: number;
}

export default function AdminCatalogPage() {
  const { isAdmin, loading } = useAdminCheck();
  const [productsLoading, setProductsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);

  // États des filtres avancés
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tous les articles');
  const [statusFilter, setStatusFilter] = useState('Tous');
  const [stockFilter, setStockFilter] = useState('Tous');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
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

  const [productFormData, setProductFormData] = useState({
    name: '',
    description: '',
    price: '',
    original_price: '',
    discount: '',
    images: [] as File[],
    imagePreviews: [] as string[],
    category_id: '',
    unit: 'pièce',
    stock: '',
    is_active: true,
    is_featured: false,
    // Options de variantes
    colors: [] as string[],
    sizes: [] as string[],
    weights: [] as string[],
    variants: [] as ProductVariant[],
    hasVariants: false
  });

  // Options prédéfinies pour les couleurs
  const colorOptions = [
    'Rouge', 'Bleu', 'Vert', 'Jaune', 'Orange', 'Violet', 'Rose', 'Noir', 'Blanc', 'Gris', 'Marron', 'Beige', 'Navy', 'Turquoise', 'Bordeaux'
  ];

  // Options prédéfinies pour les tailles
  const sizeOptions = [
    'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50'
  ];

  // Options prédéfinies pour les poids
  const weightOptions = [
    '100g', '250g', '500g', '1kg', '2kg', '5kg', '10kg', '20kg'
  ];

  // API utility function inside component
  const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
    const token = useAuthStore.getState().accessToken;
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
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

  const encodeVariantOptions = (values: string[]) => (
    values.length > 0 ? JSON.stringify(values) : null
  );

  const parseVariantOptions = (value: Product['colors']): string[] => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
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
      // Debug log
      console.log('[DEBUG] Categories response:', response);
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
    // Debug log
    try {
      // Build query parameters for filtering
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '50', // Load more products for admin
        ...(searchQuery && { search: searchQuery }),
        ...(selectedCategory !== 'Tous les articles' && {
          category_id: dbCategories.find(c => c.name === selectedCategory)?.id?.toString()
        }),
        ...(statusFilter !== 'Tous' && {
          is_active: statusFilter === 'Actif' ? 'true' : 'false'
        }),
        ...(stockFilter === 'En stock' && { min_stock: '1' }),
        ...(stockFilter === 'Rupture' && { max_stock: '0' }),
        ...(stockFilter === 'Faible' && { min_stock: '1', max_stock: '10' }),
        ...(priceRange.min && { min_price: priceRange.min }),
        ...(priceRange.max && { max_price: priceRange.max }),
        ...(sortBy && { sort: sortBy }),
        ...(sortOrder && { order: sortOrder }),
      });

      // Debug log
      const response = await apiRequest(`/products?${params}`);
      // Debug log
      setProducts(response.data || []);
    } catch (err) {
      // Error silently ignored
      // Fallback to empty array if API fails
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  // Gestion des actions en lot
  const handleBulkActivate = async () => {
    if (selectedProducts.length === 0) return;
    try {
      const response = await apiRequest('/products/bulk/activate', {
        method: 'POST',
        body: JSON.stringify({ product_ids: selectedProducts }),
      });

      // Check the bulk operation results
      const { success_count, error_count, results } = response.data;

      if (error_count > 0) {
        const failedProducts = results.filter((r: any) => !r.success);
        const errorMessages = failedProducts.map((r: any) => `Produit ${r.product_id}: ${r.error}`).join('\n');

        if (success_count > 0) {
          setErrorTitle('Activation partielle');
          setErrorMessage(`Certains produits n'ont pas pu être activés:\n${errorMessages}\n\n${success_count} produit(s) activé(s) avec succès.`);
        } else {
          setErrorTitle('Erreur d\'activation');
          setErrorMessage(`Aucun produit n'a pu être activé:\n${errorMessages}`);
        }
        setShowErrorDialog(true);
      } else {
        setSuccessTitle('Activation réussie');
        setSuccessMessage(`${success_count} produit(s) activé(s) avec succès.`);
        setShowSuccessDialog(true);
      }

      // Update local state for successfully activated products
      const successfulIds = results.filter((r: any) => r.success).map((r: any) => r.product_id);
      setProducts(prev => prev.map(p =>
        successfulIds.includes(p.id) ? { ...p, is_active: true } : p
      ));
      setSelectedProducts([]);
    } catch (err: any) {
      // Error silently ignored;
      setErrorTitle('Erreur d\'activation');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de l\'activation.');
      setShowErrorDialog(true);
    }
  };

  const handleBulkDeactivate = async () => {
    if (selectedProducts.length === 0) return;
    try {
      const response = await apiRequest('/products/bulk/deactivate', {
        method: 'POST',
        body: JSON.stringify({ product_ids: selectedProducts }),
      });

      // Check the bulk operation results
      const { success_count, error_count, results } = response.data;

      if (error_count > 0) {
        const failedProducts = results.filter((r: any) => !r.success);
        const errorMessages = failedProducts.map((r: any) => `Produit ${r.product_id}: ${r.error}`).join('\n');

        if (success_count > 0) {
          setErrorTitle('Désactivation partielle');
          setErrorMessage(`Certains produits n'ont pas pu être désactivés:\n${errorMessages}\n\n${success_count} produit(s) désactivé(s) avec succès.`);
        } else {
          setErrorTitle('Erreur de désactivation');
          setErrorMessage(`Aucun produit n'a pu être désactivé:\n${errorMessages}`);
        }
        setShowErrorDialog(true);
      } else {
        setSuccessTitle('Désactivation réussie');
        setSuccessMessage(`${success_count} produit(s) désactivé(s) avec succès.`);
        setShowSuccessDialog(true);
      }

      // Update local state for successfully deactivated products
      const successfulIds = results.filter((r: any) => r.success).map((r: any) => r.product_id);
      setProducts(prev => prev.map(p =>
        successfulIds.includes(p.id) ? { ...p, is_active: false } : p
      ));
      setSelectedProducts([]);
    } catch (err: any) {
      // Error silently ignored;
      setErrorTitle('Erreur de désactivation');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de la désactivation.');
      setShowErrorDialog(true);
    }
  };

  const handleStockUpdateResult = (
    response: any,
    successTitleText: string,
    successMessageText: (count: number) => string
  ) => {
    const { success_count, error_count, results } = response.data;

    if (error_count > 0) {
      const failedProducts = results.filter((r: any) => !r.success);
      const errorMessages = failedProducts.map((r: any) => `Produit ${r.product_id}: ${r.error}`).join('\n');

      if (success_count > 0) {
        setErrorTitle('Mise à jour partielle');
        setErrorMessage(`Certains produits n'ont pas pu être mis à jour:\n${errorMessages}\n\n${success_count} produit(s) mis à jour avec succès.`);
      } else {
        setErrorTitle('Erreur de stock');
        setErrorMessage(`Aucun produit n'a pu être mis à jour:\n${errorMessages}`);
      }
      setShowErrorDialog(true);
    } else {
      setSuccessTitle(successTitleText);
      setSuccessMessage(successMessageText(success_count));
      setShowSuccessDialog(true);
    }

    return results.filter((r: any) => r.success).map((r: any) => r.product_id);
  };

  const markProductOutOfStock = async (product: Product) => {
    if (product.stock === 0) return;

    try {
      const response = await apiRequest('/products/bulk/update-stock', {
        method: 'POST',
        body: JSON.stringify({ product_ids: [product.id], stock: 0 }),
      });

      const successfulIds = handleStockUpdateResult(
        response,
        'Stock mis à jour',
        () => 'Le produit est maintenant marqué en rupture de stock.'
      );

      setProducts(prev => prev.map(p =>
        successfulIds.includes(p.id) ? { ...p, stock: 0 } : p
      ));
    } catch (err: any) {
      setErrorTitle('Erreur de stock');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de la mise à jour du stock.');
      setShowErrorDialog(true);
    }
  };

  const handleBulkMarkOutOfStock = async () => {
    if (selectedProducts.length === 0) return;

    try {
      const response = await apiRequest('/products/bulk/update-stock', {
        method: 'POST',
        body: JSON.stringify({ product_ids: selectedProducts, stock: 0 }),
      });

      const successfulIds = handleStockUpdateResult(
        response,
        'Stock mis à jour',
        (count) => `${count} produit(s) marqué(s) en rupture de stock.`
      );

      setProducts(prev => prev.map(p =>
        successfulIds.includes(p.id) ? { ...p, stock: 0 } : p
      ));
      setSelectedProducts([]);
    } catch (err: any) {
      setErrorTitle('Erreur de stock');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de la mise à jour du stock.');
      setShowErrorDialog(true);
    }
  };

  const toggleProductActive = async (product: Product) => {
    try {
      await apiRequest(`/products/${product.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !product.is_active }),
      });

      // Update local state
      setProducts(prev => prev.map(p =>
        p.id === product.id ? { ...p, is_active: !p.is_active } : p
      ));

      setSuccessTitle('Modification réussie');
      setSuccessMessage(`Le produit a été ${!product.is_active ? 'activé' : 'désactivé'} avec succès.`);
      setShowSuccessDialog(true);
    } catch (err: any) {
      // Error silently ignored;
      setErrorTitle('Erreur de modification');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de la modification.');
      setShowErrorDialog(true);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0) return;
    setConfirmTitle('Confirmer la suppression');
    setConfirmMessage(`Êtes-vous sûr de vouloir supprimer ${selectedProducts.length} produit(s) ? Cette action est irréversible.`);
    setConfirmAction(() => async () => {
      setShowConfirmDialog(false);

      try {
        const response = await apiRequest('/products/bulk/delete', {
          method: 'POST',
          body: JSON.stringify({ product_ids: selectedProducts }),
        });

        // Check the bulk operation results
        const { success_count, error_count, results } = response.data;

        if (error_count > 0) {
          // Some deletions failed
          const failedProducts = results.filter((r: any) => !r.success);
          const errorMessages = failedProducts.map((r: any) => `Produit ${r.product_id}: ${r.error}`).join('\n');

          if (success_count > 0) {
            // Partial success
            setErrorTitle('Suppression partielle');
            setErrorMessage(`Certains produits n'ont pas pu être supprimés:\n${errorMessages}\n\n${success_count} produit(s) supprimé(s) avec succès.`);
          } else {
            // Complete failure
            setErrorTitle('Erreur de suppression');
            setErrorMessage(`Aucun produit n'a pu être supprimé:\n${errorMessages}`);
          }
          setShowErrorDialog(true);

          // Still update local state for successfully deleted products
          const successfulIds = results.filter((r: any) => r.success).map((r: any) => r.product_id);
          if (successfulIds.length > 0) {
            setProducts(prev => prev.filter(p => !successfulIds.includes(p.id)));
          }
        } else {
          // All deletions successful
          setProducts(prev => prev.filter(p => !selectedProducts.includes(p.id)));
          setSuccessTitle('Suppression réussie');
          setSuccessMessage(`${success_count} produit(s) supprimé(s) avec succès.`);
          setShowSuccessDialog(true);
        }

        setSelectedProducts([]);
      } catch (err: any) {
        // Error silently ignored;
        setErrorTitle('Erreur de suppression');
        setErrorMessage(err.message || 'Une erreur s\'est produite lors de la suppression.');
        setShowErrorDialog(true);
      }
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

    try {
      await apiRequest('/products/bulk/change-category', {
        method: 'POST',
        body: JSON.stringify({
          product_ids: selectedProducts,
          category_id: Number.parseInt(selectedCategoryId)
        }),
      });

      // Update local state
      setProducts(prev => prev.map(p =>
        selectedProducts.includes(p.id) ? { ...p, category_id: Number.parseInt(selectedCategoryId) } : p
      ));
      setSuccessTitle('Modification réussie');
      setSuccessMessage('La catégorie des produits a été mise à jour avec succès.');
      setShowSuccessDialog(true);
      setSelectedProducts([]);
    } catch (err: any) {
      // Error silently ignored;
      setErrorTitle('Erreur de modification');
      setErrorMessage(err.message || 'Une erreur s\'est produite lors de la modification de la catégorie.');
      setShowErrorDialog(true);
    }
  };

  const handleProductInputChange = (field: string, value: string | boolean | number | string[]) => {
    // Debug log for category changes
    if (field === 'category_id') {
      console.log('[DEBUG] handleProductInputChange category_id:', value, typeof value);
    }
    setProductFormData(prev => ({ ...prev, [field]: value }));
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

    setProductFormData({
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
      // Reset variant options
      colors: [],
      sizes: [],
      weights: [],
      variants: [],
      hasVariants: false
    });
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
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'Tous les articles' ||
      (product.category_id &&
        dbCategories.find(c => c.id === product.category_id)?.name === selectedCategory);
    const matchesStatus =
      statusFilter === 'Tous' ||
      (statusFilter === 'Actif' && product.is_active) ||
      (statusFilter === 'Inactif' && !product.is_active);
    const matchesStock =
      stockFilter === 'Tous' ||
      (stockFilter === 'En stock' && product.stock > 0) ||
      (stockFilter === 'Rupture' && product.stock === 0) ||
      (stockFilter === 'Faible' && product.stock > 0 && product.stock <= 10);
    const matchesPrice =
      (!priceRange.min || Number.parseFloat(product.price.toString()) >= Number.parseFloat(priceRange.min)) &&
      (!priceRange.max || Number.parseFloat(product.price.toString()) <= Number.parseFloat(priceRange.max));

    return matchesSearch && matchesCategory && matchesStatus && matchesStock && matchesPrice;
  }).sort((a, b) => {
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
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Options pour les filtres
  const filterCategories = [
    'Tous les articles',
    ...dbCategories.map(cat => cat.name)
  ];

  const statusOptions = ['Tous', 'Actif', 'Inactif'];
  const stockOptions = ['Tous', 'En stock', 'Faible', 'Rupture'];
  const sortOptions = [
    { value: 'created_at', label: 'Date de création' },
    { value: 'name', label: 'Nom' },
    { value: 'price', label: 'Prix' },
    { value: 'stock', label: 'Stock' }
  ];

  if (loading) {
    return <AdminLoadingState message="Chargement du catalogue..." />;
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
            <h1 className="text-3xl font-bold mb-2">Catalogue 📦</h1>
            <p className="text-orange-100 text-lg">Gérez votre inventaire et vos produits</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-shopping-bag-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total produits</p>
              <p className="text-2xl font-bold text-gray-900">{products.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Produits actifs</p>
              <p className="text-2xl font-bold text-gray-900">
                {products.filter(p => p.is_active).length}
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
              <p className="text-sm font-medium text-gray-600">En rupture</p>
              <p className="text-2xl font-bold text-gray-900">
                {products.filter(p => p.stock === 0).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <i className="ri-alert-line text-2xl text-red-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Valeur totale</p>
              <p className="text-2xl font-bold text-gray-900">
                {products.reduce((sum, p) => sum + ((Number.parseFloat(p.price.toString()) || 0) * p.stock), 0).toFixed(0)} FCFA
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>
      </div>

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
            className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
          >
            <i className="ri-add-line text-lg"></i> Nouvel article
          </button>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6">
          {/* Recherche */}
          <div className="xl:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Recherche</label>
            <div className="relative">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                type="text"
                placeholder="Nom ou description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
              />
            </div>
          </div>

          {/* Catégorie */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
            >
              {filterCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Statut */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
            >
              {statusOptions.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          {/* Stock */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Stock</label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
            >
              {stockOptions.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          {/* Prix min/max */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Prix (FCFA)</label>
            <div className="flex gap-1">
              <input
                type="number"
                placeholder="Min"
                value={priceRange.min}
                onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
              />
              <input
                type="number"
                placeholder="Max"
                value={priceRange.max}
                onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                className="w-full px-2 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Tri et actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">Trier par:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded text-sm cursor-pointer"
              >
                {sortOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-1 border border-gray-300 rounded hover:bg-gray-50"
              >
                <i className={`ri-sort-${sortOrder === 'asc' ? 'asc' : 'desc'} text-sm`}></i>
              </button>
            </div>

            {/* Mode d'affichage */}
            <div className="flex items-center gap-1 border border-gray-300 rounded">
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 ${viewMode === 'table' ? 'bg-[#FE7C04] text-white' : 'hover:bg-gray-50'}`}
              >
                <i className="ri-list-check text-sm"></i>
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-[#FE7C04] text-white' : 'hover:bg-gray-50'}`}
              >
                <i className="ri-layout-grid-line text-sm"></i>
              </button>
            </div>
          </div>

          {/* Actions en lot */}
          {selectedProducts.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">{selectedProducts.length} sélectionné(s)</span>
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
                  onClick={handleBulkChangeCategory}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 transition-colors"
                >
                  Changer cat.
                </button>
                <button
                  onClick={handleBulkMarkOutOfStock}
                  className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
                >
                  Rupture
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
      </div>

      {/* Liste des produits */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {productsLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={`skeleton-${index}`} className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="w-20 h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="p-12 text-center">
            <i className="ri-shopping-bag-line text-6xl text-gray-300 mb-4"></i>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun produit trouvé</h3>
            <p className="text-gray-600 mb-6">Aucun produit ne correspond à vos critères de recherche.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Tous les articles');
                setStatusFilter('Tous');
                setStockFilter('Tous');
                setPriceRange({ min: '', max: '' });
              }}
              className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : viewMode === 'table' ? (
          <AdminTable
            columns={[
              { key: 'select', header: '', render: (_: any, item: any) => (
                <input
                  type="checkbox"
                  checked={selectedProducts.includes(item.id)}
                  onChange={() => toggleSelectProduct(item.id)}
                  className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                />
              )},
              { key: 'name', header: 'Nom', render: (_: any, item: any) => (
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-800">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.description?.slice(0, 50)}...</div>
                  </div>
                </div>
              )},
              { key: 'category', header: 'Catégorie', render: (_: any, item: any) => (
                dbCategories.find(c => c.id === item.category_id)?.name || 'N/A'
              )},
              { key: 'price', header: 'Prix', render: (_: any, item: any) => (
                <div>
                  <div className="text-sm font-semibold text-gray-800">{(Number.parseFloat(item.price) || 0).toFixed(0)} FCFA</div>
                  {item.discount && (
                    <div className="text-xs text-green-600">-{Number.parseFloat(item.discount) || 0}%</div>
                  )}
                </div>
              )},
              { key: 'stock', header: 'Stock', render: (_: any, item: any) => (
                <span className={`text-sm font-medium ${
                  item.stock === 0 ? 'text-red-600' :
                  item.stock <= 10 ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {item.stock === 0 ? 'Rupture' : item.stock}
                </span>
              )},
              { key: 'status', header: 'Statut', render: (_: any, item: any) => (
                <button
                  onClick={() => toggleProductActive(item)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    item.is_active
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  {item.is_active ? 'Actif' : 'Inactif'}
                </button>
              )},
              { key: 'actions', header: '', render: (_: any, item: any) => (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEditProduct(item)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-blue-100 text-blue-600 rounded transition-colors cursor-pointer"
                    title="Modifier le produit"
                  >
                    <i className="ri-edit-line"></i>
                  </button>
                  <button
                    onClick={() => markProductOutOfStock(item)}
                    disabled={item.stock === 0}
                    className="w-8 h-8 flex items-center justify-center hover:bg-red-100 text-red-600 rounded transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Marquer en rupture de stock"
                  >
                    <i className="ri-alert-line"></i>
                  </button>
                </div>
              )}
            ]}
            data={paginatedProducts}
          />
        ) : (
          /* Vue grille */
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedProducts.map(product => (
                <div
                  key={product.id}
                  className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="relative">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-48 object-cover"
                    />
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.id)}
                      onChange={() => toggleSelectProduct(product.id)}
                      className="absolute top-2 left-2 w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                    />
                  </div>
                  <div className="p-4">
                    <h4 className="font-semibold text-gray-800 mb-1">{product.name}</h4>
                    <p className="text-lg font-bold text-[#FE7C04] mb-2">{(Number.parseFloat(product.price.toString()) || 0).toFixed(0)} FCFA</p>
                    <div className="flex items-center justify-between text-sm mb-3">
                      <span className={`${product.is_active ? 'text-green-600' : 'text-red-600'} font-medium`}>
                        {product.is_active ? 'Actif' : 'Inactif'}
                      </span>
                      <div className="flex items-center gap-2">
                        {product.is_featured && (
                          <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                            <i className="ri-star-fill mr-1"></i>Vedette
                          </span>
                        )}
                        <span className={product.stock === 0 ? 'text-red-600 font-medium' : 'text-gray-500'}>
                          {product.stock === 0 ? 'Rupture' : product.stock}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleEditProduct(product)}
                        className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 rounded-lg transition-colors text-sm font-medium cursor-pointer border border-gray-200"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => markProductOutOfStock(product)}
                        disabled={product.stock === 0}
                        className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors text-sm font-medium cursor-pointer border border-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Rupture
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mt-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Affichage de {(currentPage - 1) * itemsPerPage + 1} à {Math.min(currentPage * itemsPerPage, filteredProducts.length)} sur {filteredProducts.length} produits
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                Précédent
              </button>
              <span className="text-sm text-gray-600 px-3">
                Page {currentPage} sur {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
              >
                Suivant
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Produit */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 overflow-y-auto py-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full p-6 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FE7C04] rounded-lg flex items-center justify-center">
                  <i className="ri-shopping-bag-line text-white text-xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">
                  {editingProduct ? 'Modifier le produit' : 'Créer un produit'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowProductModal(false);
                  setEditingProduct(null);
                  resetProductForm();
                }}
                className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Informations de base */}
                <div className="md:col-span-2">
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <i className="ri-information-line text-[#FE7C04]"></i> Informations de base
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                          <i className="ri-price-tag-3-line text-gray-500"></i> Nom du produit *
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: iPhone 15 Pro Max"
                          value={productFormData.name}
                          onChange={(e) => handleProductInputChange('name', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                          <i className="ri-archive-line text-gray-500"></i> Stock *
                        </label>
                        <input
                          type="number"
                          placeholder="Ex: 50"
                          value={productFormData.stock}
                          onChange={(e) => handleProductInputChange('stock', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Prix et remises */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <i className="ri-money-dollar-circle-line text-blue-600"></i> Prix et remises
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Prix de vente (FCFA) *</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Ex: 150000"
                        value={productFormData.price}
                        onChange={(e) => handleProductInputChange('price', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Prix barré (FCFA) - Laissez vide si pas de remise</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Ex: 180000"
                        value={productFormData.original_price}
                        onChange={(e) => handleProductInputChange('original_price', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Remise (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Ex: 15"
                        value={productFormData.discount}
                        onChange={(e) => handleProductInputChange('discount', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Catégorie et unité */}
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <i className="ri-folder-line text-green-600"></i>
                    Organisation
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label>
                      <select
                        value={productFormData.category_id}
                        onChange={(e) => {
                          console.log('[DEBUG] Category onChange:', e.target.value);
                          handleProductInputChange('category_id', e.target.value);
                        }}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                        disabled={categoriesLoading}
                      >
                        <option value="">
                          {categoriesLoading ? 'Chargement des catégories...' : 'Sélectionner une catégorie'}
                        </option>
                        {dbCategories.map(cat => (
                          <option key={cat.id} value={cat.id} data-testid={`category-option-${cat.id}`}>
                            {cat.name} (id: {cat.id})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Unité de mesure</label>
                      <input
                        type="text"
                        list="product-unit-options"
                        value={productFormData.unit}
                        onChange={(e) => handleProductInputChange('unit', e.target.value)}
                        placeholder="Ex: pièce, kg, 5kg, litre, pack"
                        maxLength={20}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        required
                      />
                      <datalist id="product-unit-options">
                        <option value="pièce" />
                        <option value="kg" />
                        <option value="5kg" />
                        <option value="litre" />
                        <option value="5L" />
                        <option value="pack" />
                      </datalist>
                      <p className="text-xs text-gray-500 mt-1">
                        Exemple: pour afficher 10000 FCFA/5kg, mettez 5kg.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <i className="ri-file-text-line text-gray-500"></i>
                    Description du produit
                  </label>
                  <textarea
                    placeholder="Décrivez les caractéristiques, avantages et spécifications de votre produit..."
                    value={productFormData.description}
                    onChange={(e) => handleProductInputChange('description', e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>

                {/* Images du produit */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
                    <i className="ri-image-line text-gray-500"></i>
                    Photos du produit *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[0, 1, 2, 3].map((index) => (
                      <div key={`image-slot-${index}`} className="relative">
                        <div className="aspect-square border-2 border-dashed border-gray-300 rounded-lg overflow-hidden hover:border-[#FE7C04] transition-colors">
                          {productFormData.imagePreviews[index] ? (
                            <div className="relative h-full">
                              <img
                                src={productFormData.imagePreviews[index]}
                                alt={`Photo ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                              >
                                <i className="ri-close-line text-xs"></i>
                              </button>
                              {index === 0 && (
                                <div className="absolute bottom-2 left-2 bg-[#FE7C04] text-white text-xs px-2 py-1 rounded">
                                  Principale
                                </div>
                              )}
                            </div>
                          ) : (
                            <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer text-gray-400 hover:text-[#FE7C04] transition-colors">
                              <i className="ri-camera-line text-2xl mb-2"></i>
                              <span className="text-xs text-center">
                                {index === 0 ? 'Photo principale *' : `Photo ${index + 1} (optionnel)`}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageChange(e, index)}
                                className="hidden"
                                required={index === 0 && !editingProduct}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Formats acceptés: JPG, PNG, GIF. Taille maximale: 5MB par image.
                  </p>
                </div>

                {/* Options de variantes */}
                <div className="md:col-span-2">
                  <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg p-4 border border-orange-100">
                    <div className="flex items-center gap-2 mb-4">
                      <i className="ri-settings-3-line text-orange-600"></i>
                      <span className="text-sm font-semibold text-gray-800">Options de produit (Variantes)</span>
                    </div>
                    
                    {/* Toggle pour activer les variantes */}
                    <label className="flex items-center gap-3 cursor-pointer mb-4 pb-4 border-b border-orange-200">
                      <input
                        type="checkbox"
                        checked={productFormData.hasVariants}
                        onChange={(e) => handleProductInputChange('hasVariants', e.target.checked)}
                        className="w-5 h-5 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                      />
                      <span className="text-sm font-medium text-gray-700">Ce produit a des options (couleurs, tailles, poids)</span>
                    </label>

                    {productFormData.hasVariants && (
                      <div className="space-y-4">
                        {/* Couleurs */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Couleurs disponibles
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {colorOptions.map(color => (
                              <button
                                key={color}
                                type="button"
                                onClick={() => {
                                  const current = productFormData.colors;
                                  const newColors = current.includes(color)
                                    ? current.filter(c => c !== color)
                                    : [...current, color];
                                  handleProductInputChange('colors', newColors);
                                }}
                                className={`px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer ${
                                  productFormData.colors.includes(color)
                                    ? 'bg-orange-500 text-white border-orange-500'
                                    : 'bg-white text-gray-600 border-gray-300 hover:border-orange-400'
                                }`}
                              >
                                {color}
                              </button>
                            ))}
                          </div>
                          {productFormData.colors.length > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {productFormData.colors.length} couleur(s) sélectionnée(s)
                            </p>
                          )}
                        </div>

                        {/* Tailles */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Tailles disponibles
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {sizeOptions.map(size => (
                              <button
                                key={size}
                                type="button"
                                onClick={() => {
                                  const current = productFormData.sizes;
                                  const newSizes = current.includes(size)
                                    ? current.filter(s => s !== size)
                                    : [...current, size];
                                  handleProductInputChange('sizes', newSizes);
                                }}
                                className={`px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer ${
                                  productFormData.sizes.includes(size)
                                    ? 'bg-blue-500 text-white border-blue-500'
                                    : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
                                }`}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                          {productFormData.sizes.length > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {productFormData.sizes.length} taille(s) sélectionnée(s)
                            </p>
                          )}
                        </div>

                        {/* Poids */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Poids disponibles
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {weightOptions.map(weight => (
                              <button
                                key={weight}
                                type="button"
                                onClick={() => {
                                  const current = productFormData.weights;
                                  const newWeights = current.includes(weight)
                                    ? current.filter(w => w !== weight)
                                    : [...current, weight];
                                  handleProductInputChange('weights', newWeights);
                                }}
                                className={`px-3 py-1.5 text-xs rounded-full border transition-all cursor-pointer ${
                                  productFormData.weights.includes(weight)
                                    ? 'bg-green-500 text-white border-green-500'
                                    : 'bg-white text-gray-600 border-gray-300 hover:border-green-400'
                                }`}
                              >
                                {weight}
                              </button>
                            ))}
                          </div>
                          {productFormData.weights.length > 0 && (
                            <p className="text-xs text-gray-500 mt-1">
                              {productFormData.weights.length} poids sélectionné(s)
                            </p>
                          )}
                        </div>

                        {/* Résumé des variantes */}
                        {(productFormData.colors.length > 0 || productFormData.sizes.length > 0 || productFormData.weights.length > 0) && (
                          <div className="bg-white rounded-lg p-3 border border-gray-200">
                            <p className="text-xs font-medium text-gray-700 mb-1">
                              <i className="ri-information-line mr-1"></i>
                              Variantes générées automatiquement:
                            </p>
                            <p className="text-xs text-gray-500">
                              {Math.max(1, productFormData.colors.length) * Math.max(1, productFormData.sizes.length) * Math.max(1, productFormData.weights.length)} combinaison(s) possible(s)
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Statut */}
                <div className="md:col-span-2">
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productFormData.is_active}
                        onChange={(e) => handleProductInputChange('is_active', e.target.checked)}
                        className="w-5 h-5 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                      />
                      <div className="flex items-center gap-2">
                        <i className="ri-eye-line text-gray-500"></i>
                        <span className="text-sm font-medium text-gray-700">Produit visible sur la boutique</span>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productFormData.is_featured}
                        onChange={(e) => handleProductInputChange('is_featured', e.target.checked)}
                        className="w-5 h-5 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                      />
                      <div className="flex items-center gap-2">
                        <i className="ri-star-line text-gray-500"></i>
                        <span className="text-sm font-medium text-gray-700">Produit en vedette (apparaît dans "Produits en vedette")</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowProductModal(false);
                    setEditingProduct(null);
                    resetProductForm();
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <i className="ri-close-line"></i> Annuler
                </button>
                <button
                  type="submit"
                  disabled={productsLoading}
                  className="flex-1 px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {productsLoading ? (
                    <>
                      <i className="ri-loader-4-line animate-spin"></i> Enregistrement...
                    </>
                  ) : (
                    <>
                      <i className="ri-save-line"></i> {editingProduct ? 'Mettre à jour' : 'Créer le produit'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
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
        <Modal
          isOpen={showCategoryModal}
          onClose={() => setShowCategoryModal(false)}
          title="Changer la catégorie"
          size="md"
        >
          <div className="space-y-4">
            <p className="text-gray-600">
              Sélectionnez la nouvelle catégorie pour les {selectedProducts.length} produit(s) sélectionné(s).
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nouvelle catégorie
              </label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
              >
                <option value="">
                  {categoriesLoading ? 'Chargement des catégories...' : 'Sélectionner une catégorie'}
                </option>
                {dbCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-4 pt-4">
              <button
                onClick={() => setShowCategoryModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={confirmBulkChangeCategory}
                disabled={!selectedCategoryId}
                className="flex-1 px-4 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Changer la catégorie
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
