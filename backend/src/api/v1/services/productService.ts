// @ts-ignore
import { Decimal } from '@prisma/client/runtime/library';
import { ProductRepository, ProductFilters } from '../repositories/productRepository';
import { CloudinaryService } from '../../../core/services/cloudinaryService';
import smartCacheService from '../../../core/services/smartCacheService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  successResponse,
  paginatedResponse,
  generateProductLinks,
  generatePaginationLinks,
} from '../../../core/utils/responseFormatter';
import { productsCreatedTotal } from '../../../core/services/metricsService';

export interface CreateProductData {
  name: string;
  description?: string;
  price: number;
  original_price?: number | null;
  discount?: number | null;
  category_id?: number;
  unit: string;
  stock: number;
  is_active: boolean;
  has_variants?: boolean;
  colors?: string | null;
  sizes?: string | null;
  weights?: string | null;
  images?: Express.Multer.File[];
}

export interface UpdateProductData {
  name?: string;
  description?: string;
  price?: number;
  original_price?: number | null;
  discount?: number | null;
  category_id?: number;
  unit?: string;
  stock?: number;
  is_active?: boolean;
  is_featured?: boolean;
  has_variants?: boolean;
  colors?: string | null;
  sizes?: string | null;
  weights?: string | null;
  deleted_at?: Date;
}

export interface ProductBulkOperationResult {
  success_count: number;
  error_count: number;
  results: Array<{
    product_id: number;
    success: boolean;
    error?: string;
  }>;
}

export class ProductService {
  private productRepository = new ProductRepository();

  async getProducts(filters: ProductFilters = {}, page = 1, limit = 20) {
    // Validation des paramètres
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    // Créer une clé de cache basée sur les filtres et la pagination
     
    const cacheKey = `products:list:${JSON.stringify({ filters, page, limit })}`;

    return smartCacheService.getOrSet(
      cacheKey,
      async () => {
         
        const result = await this.productRepository.findAll(filters, page, limit);
        return paginatedResponse(
          result.products,
          result.pagination,
          generatePaginationLinks(page, limit, result.pagination.total_pages)
        );
      },
      { ttl: 300, tags: ['product', 'product:list'] } // 5 minutes TTL
    );
  }

  async getProductById(id: number) {
     
    const product = await smartCacheService.getEntity(
      'product',
      id,
      () => this.productRepository.findById(id),
      300 // 5 minutes
    );

    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    return successResponse(product, generateProductLinks(product));
  }

  async getPublicProductById(id: number) {
     
    const product = await this.productRepository.findById(id);

    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    // Vérifier que le produit est actif pour les utilisateurs publics
    if (!product.is_active) {
      throw new AppError(
        "Le produit demandé n'est pas disponible",
        ResponseCodes.PRODUCT_NOT_FOUND,
        404
      );
    }

    return successResponse(product, generateProductLinks(product));
  }

  async getProductStats() {
     
    const stats = await smartCacheService.getOrSet(
      'product:stats',
      () => this.productRepository.getStats(),
      { ttl: 600, tags: ['product:stats'] } // 10 minutes
    );

    return successResponse(stats, {
      products: { href: '/api/v1/products' },
    });
  }

  /**
   * Invalide le cache d'un produit spécifique
   */
  private async invalidateProductCache(productId: number) {
    await smartCacheService.invalidateEntity('product', productId);
    await smartCacheService.invalidateByTags([
      'product',
      'product:list',
      'product:stats',
      'product:featured',
      'product:top',
      'product:by-category',
      'products:popular',
    ]);
  }

  async createProduct(data: CreateProductData) {
    // Validation des données
    await this.validateProductData(data);

    // Vérifier l'unicité du nom (optionnel, selon les règles métier)
    // const nameExists = await this.productRepository.isNameUnique(data.name);
    // if (!nameExists) {
    //   throw new AppError('Un produit avec ce nom existe déjà', ResponseCodes.PRODUCT_NAME_EXISTS, 409);
    // }

    // Vérifier que la catégorie existe si fournie
    if (data.category_id) {
      // Note: Cette vérification nécessiterait une méthode dans le repository
      // Pour l'instant, on laisse Prisma gérer la contrainte de clé étrangère
    }

     
    const product = await this.productRepository.create({
      name: data.name,
      description: data.description,
      price: new Decimal(data.price),
      original_price: data.original_price ? new Decimal(data.original_price) : undefined,
      discount: data.discount ? new Decimal(data.discount) : undefined,
      category_id: data.category_id,
      unit: data.unit,
      stock: data.stock,
      is_active: data.is_active,
      has_variants: data.has_variants || false,
      colors: data.colors || null,
      sizes: data.sizes || null,
      weights: data.weights || null,
    });

    // Upload des images si fournies
     
    let mainImageUrl = '';
    console.log('[ProductService] Images received:', data.images?.length || 0);
    if (data.images && data.images.length > 0) {
      for (let i = 0; i < data.images.length; i++) {
         
        const file = data.images[i];
        
        console.log('[ProductService] Processing image', i, ':', file?.originalname, 'Buffer:', file?.buffer?.length);
        
        // Skip empty/null files
        if (!file || !file.buffer) {
          console.log('[ProductService] Skipping image', i, '- no buffer');
          continue;
        }
        
        try {
          // Validation du fichier
          CloudinaryService.validateImageFile(file, 'product');

          // Upload de l'image
           
          const imageUrl = await CloudinaryService.uploadProductImage(file, product.name, i);

          // Ajouter l'image à la base de données
           
          const imageData = {
            filename: `${product.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}_${i}`,
            original_name: file.originalname,
            mime_type: file.mimetype,
            size: file.size,
            path: imageUrl,
            is_main: i === 0, // Première image comme principale
          };

          await this.productRepository.addProductImage(product.id, imageData);

          // Sauvegarder l'URL de l'image principale
          if (i === 0) {
            mainImageUrl = imageUrl;
          }
        } catch (error) {
          console.error(`Erreur lors de l'upload de l'image ${i}:`, error);
          // Continue avec les autres images
        }
      }

      // Mettre à jour l'image principale du produit
      if (mainImageUrl) {
        await this.productRepository.update(product.id, { image: mainImageUrl });
      }
    }

    // Recharger le produit avec les images
     
    const productWithImages = await this.productRepository.findById(product.id);

    // Incrémenter la métrique business
    productsCreatedTotal.inc();

    // Invalider le cache des produits et des statistiques
    await smartCacheService.invalidateByTags(['product:stats', 'product', 'product:list']);

    return successResponse(productWithImages, generateProductLinks(productWithImages));
  }

  async updateProduct(id: number, data: UpdateProductData) {
    // Vérifier que le produit existe
     
    const existingProduct = await this.productRepository.findById(id);
    if (!existingProduct) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    // Validation des données
    await this.validateProductData(data, id);

    // Vérifier que la catégorie existe si modifiée
    if (data.category_id !== undefined) {
      // Note: Cette vérification nécessiterait une méthode dans le repository
    }

     
    const product = await this.productRepository.update(id, {
      ...data,
      price: data.price ? new Decimal(data.price) : undefined,
      original_price:
        data.original_price === null
          ? null
          : data.original_price !== undefined
            ? new Decimal(data.original_price)
            : undefined,
      discount:
        data.discount === null
          ? null
          : data.discount !== undefined
            ? new Decimal(data.discount)
            : undefined,
    });

    // Invalider le cache du produit
    await this.invalidateProductCache(id);

    return successResponse(product, generateProductLinks(product));
  }

  async deleteProduct(id: number) {
     
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    // Soft delete : marquer comme supprimé au lieu de supprimer physiquement
    await this.productRepository.update(id, { deleted_at: new Date() });

    // Invalider le cache du produit
    await this.invalidateProductCache(id);

    return successResponse(null, undefined, 'Produit supprimé avec succès');
  }

  async toggleProductStatus(id: number, isActive: boolean) {
     
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

     
    const updatedProduct = await this.productRepository.toggleActive(id, isActive);

    // Invalider le cache du produit
    await this.invalidateProductCache(id);

    return successResponse(updatedProduct, generateProductLinks(updatedProduct));
  }

  async uploadProductImage(id: number, file: Express.Multer.File, isMain = false) {
     
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    // Validation du fichier
    CloudinaryService.validateImageFile(file, 'product');

    try {
      // Upload de l'image
       
      const imageUrl = await CloudinaryService.uploadProductImage(file, product.name, 0);

      // Ajouter l'image à la base de données
       
      const imageData = {
        filename: `${product.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`,
        original_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        path: imageUrl,
        is_main: isMain,
      };

       
      const productImage = await this.productRepository.addProductImage(id, imageData);

      return successResponse(
        { image_url: imageUrl, image_id: productImage.id, is_main: isMain },
        { product: { href: `/api/v1/products/${id}` } }
      );
    } catch (error) {
      throw new AppError(
        "Erreur lors du téléchargement de l'image",
        ResponseCodes.IMAGE_UPLOAD_FAILED,
        500
      );
    }
  }

  async removeProductImage(productId: number, imageId: number) {
     
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    // Récupérer les informations de l'image avant suppression
     
    const productWithImages = await this.productRepository.findById(productId);
     
    const imageToDelete = productWithImages?.images?.find((img) => img.id === imageId);

    if (!imageToDelete) {
      throw new AppError("L'image demandée n'existe pas", ResponseCodes.IMAGE_NOT_FOUND, 404);
    }

    // Supprimer de Cloudinary
     
    const publicId = CloudinaryService.extractPublicId(imageToDelete.path);
    if (publicId) {
      await CloudinaryService.deleteImage(publicId);
    }

    // Supprimer de la base de données
    await this.productRepository.removeProductImage(productId, imageId);

    return successResponse(null, undefined, 'Image supprimée avec succès');
  }

  async setMainImage(productId: number, imageId: number) {
     
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new AppError("Le produit demandé n'existe pas", ResponseCodes.PRODUCT_NOT_FOUND, 404);
    }

    await this.productRepository.setMainImage(productId, imageId);

    return successResponse(
      null,
      { product: { href: `/api/v1/products/${productId}` } },
      'Image principale mise à jour'
    );
  }

  private async executeBulkOperation(
    productIds: number[],
     
    operation: (_product: any, _id: number) => Promise<void>
  ) {
    const results: ProductBulkOperationResult['results'] = [];
     
    let successCount = 0;

    for (const id of productIds) {
      try {
         
        const product = await this.productRepository.findById(id);
        if (!product) {
          results.push({ product_id: id, success: false, error: 'Produit non trouvé' });
          continue;
        }

        await operation(product, id);
        results.push({ product_id: id, success: true });
        successCount++;
      } catch (error: any) {
         
        const errorMessage = error.message || "Erreur lors de l'opération";
        results.push({ product_id: id, success: false, error: errorMessage });
      }
    }

    return {
      success: true,
      data: {
        success_count: successCount,
        error_count: productIds.length - successCount,
        results,
      },
    };
  }

  async bulkActivateProducts(productIds: number[]) {
    return this.executeBulkOperation(productIds, async (product, id) => {
      await this.productRepository.toggleActive(id, true);
    });
  }

  async bulkDeactivateProducts(productIds: number[]) {
    return this.executeBulkOperation(productIds, async (product, id) => {
      await this.productRepository.toggleActive(id, false);
    });
  }

  async bulkDeleteProducts(productIds: number[]) {
    return this.executeBulkOperation(productIds, async (product, id) => {
      // Soft delete : marquer comme supprimé au lieu de supprimer physiquement
      await this.productRepository.update(id, { deleted_at: new Date() });
    });
  }

  async bulkChangeCategory(productIds: number[], categoryId: number) {
    return this.executeBulkOperation(productIds, async (product, id) => {
      await this.productRepository.bulkChangeCategory([id], categoryId);
    });
  }

  async bulkUpdateStock(productIds: number[], stock: number) {
    const result = await this.executeBulkOperation(productIds, async (product, id) => {
      await this.productRepository.bulkUpdateStock([id], stock);
    });

    await smartCacheService.invalidateByTags(['product', 'product:list', 'product:stats']);
    await Promise.all(productIds.map((id) => smartCacheService.invalidateEntity('product', id)));

    return result;
  }

   
  private async validateProductData(
    data: Partial<
      Omit<CreateProductData, 'original_price' | 'discount'> & {
        original_price?: number | null;
        discount?: number | null;
      }
    >,
    _excludeId?: number
  ) {
    const errors: Record<string, string[]> = {};

    // Fonction pour parser les nombres (supporte format français avec virgule)
    const parseNumber = (value: any): number | undefined => {
      if (value === undefined || value === null || value === '') return undefined;
      if (typeof value === 'number') return value;
      // Remplacer la virgule par un point pour supporter le format français
      const normalized = value.toString().replace(',', '.');
      const parsed = Number.parseFloat(normalized);
      return isNaN(parsed) ? undefined : parsed;
    };

    // Validation du nom
    if (data.name !== undefined) {
      if (!data.name || data.name.trim().length === 0) {
        errors.name = ['Le nom du produit est requis'];
      } else if (data.name.length > 100) {
        errors.name = ['Le nom ne peut pas dépasser 100 caractères'];
      }
    }

    // Validation de la description
    if (data.description !== undefined && data.description && data.description.length > 1000) {
      errors.description = ['La description ne peut pas dépasser 1000 caractères'];
    }

    // Validation du prix
    const price = parseNumber(data.price);
    if (price !== undefined) {
      if (price <= 0) {
        errors.price = ['Le prix doit être positif'];
      } else if (price > 999999.99) {
        errors.price = ['Le prix ne peut pas dépasser 999999.99'];
      }
    }

    // Validation du prix original
    const originalPrice = parseNumber(data.original_price);
    if (originalPrice !== undefined) {
      if (originalPrice <= 0) {
        errors.original_price = ['Le prix original doit être positif'];
      } else if (originalPrice > 999999.99) {
        errors.original_price = ['Le prix original ne peut pas dépasser 999999.99'];
      }
    }

    // Validation de la remise
    const discount = parseNumber(data.discount);
    if (discount !== undefined) {
      if (discount < 0) {
        errors.discount = ['La remise ne peut pas être négative'];
      } else if (discount > 100) {
        errors.discount = ['La remise ne peut pas dépasser 100%'];
      }
    }

    // Validation de l'unité
    if (data.unit !== undefined) {
      if (!data.unit || data.unit.trim().length === 0) {
        errors.unit = ["L'unité est requise"];
      } else if (data.unit.length > 20) {
        errors.unit = ["L'unité ne peut pas dépasser 20 caractères"];
      }
    }

    // Validation du stock
    const stock = parseNumber(data.stock);
    if (stock !== undefined) {
      if (!Number.isInteger(stock) || stock < 0) {
        errors.stock = ['Le stock doit être un entier positif'];
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(
        'Les données fournies sont invalides',
        ResponseCodes.VALIDATION_ERROR,
        400,
        true,
        errors
      );
    }
  }

  /**
   * Récupère les produits populaires
   */
  async getPopularProducts(limit: number = 10) {
    return this.productRepository.findPopular(limit);
  }

  /**
   * Récupère les produits en vedette (meilleures offres avec discount)
   */
  async getFeaturedProducts(limit: number = 10) {
    const cacheKey = `products:featured:${limit}`;
    
    return smartCacheService.getOrSet(
      cacheKey,
      async () => {
        const products = await this.productRepository.findFeatured(limit);
        return successResponse(products);
      },
      { ttl: 300, tags: ['product', 'product:featured'] }
    );
  }

  /**
   * Récupère un produit par catégorie
   */
  async getOnePerCategory() {
    const cacheKey = 'products:one-per-category';
    
    return smartCacheService.getOrSet(
      cacheKey,
      async () => {
        const products = await this.productRepository.findOnePerCategory();
        return successResponse(products);
      },
      { ttl: 300, tags: ['product', 'product:by-category'] }
    );
  }

  /**
   * Récupère les produits vedettes (les plus populaires)
   */
  async getTopProducts(limit: number = 6) {
    const cacheKey = `products:top:${limit}`;
    
    return smartCacheService.getOrSet(
      cacheKey,
      async () => {
        const products = await this.productRepository.findTopProducts(limit);
        return successResponse(products);
      },
      { ttl: 300, tags: ['product', 'product:top'] }
    );
  }
}
