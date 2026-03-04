import { CategoryRepository, CategoryFilters } from '../repositories/categoryRepository';
import { CloudinaryService } from '../../../core/services/cloudinaryService';
import { redisService } from '../../../core/services/redisService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  successResponse,
  paginatedResponse,
  bulkOperationResponse,
  generateCategoryLinks,
  generatePaginationLinks,
  generateDeletedCategoryLinks,
} from '../../../core/utils/responseFormatter';

export interface CreateCategoryData {
  name: string;
  slug: string;
  description?: string;
  icon: string;
  color: string;
  parent_id?: number;
  display_order: number;
  is_active: boolean;
}

export interface UpdateCategoryData {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  parent_id?: number;
  display_order?: number;
  is_active?: boolean;
}

export interface BulkOperationResult {
  success_count: number;
  error_count: number;
  results: Array<{
    category_id: number;
    success: boolean;
    error?: string;
  }>;
}

export class CategoryService {
  private categoryRepository = new CategoryRepository();

  async getCategories(filters: CategoryFilters = {}, page = 1, limit = 20) {
    // Validation des paramètres
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    // Cache pour les catégories publiques (sans filtres complexes)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const isSimpleQuery = !filters.search && !filters.parent_id && filters.is_active === true;
    if (isSimpleQuery && page === 1 && limit <= 50) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const cacheKey = `categories:public:${limit}`;

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await redisService.getOrSet(
        cacheKey,
        () => this.categoryRepository.findAll(filters, page, limit),
        600 // 10 minutes
      );

      return paginatedResponse(
        result.categories,
        result.pagination,
        generatePaginationLinks(page, limit, result.pagination.total_pages)
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const result = await this.categoryRepository.findAll(filters, page, limit);

    return paginatedResponse(
      result.categories,
      result.pagination,
      generatePaginationLinks(page, limit, result.pagination.total_pages)
    );
  }

  async getCategoryById(id: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id);

    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    return successResponse(category, generateCategoryLinks(category));
  }

  async getCategoryStats() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const stats = await this.categoryRepository.getStats();

    return successResponse(stats, {
      categories: { href: '/api/v1/categories' },
    });
  }

  async createCategory(data: CreateCategoryData) {
    console.log('Début de createCategory avec données:', data);

    try {
      // Validation des données
      console.log('Validation des données...');
      await this.validateCategoryData(data);
      console.log('Validation réussie');

      // Vérifier l'unicité du slug
      console.log('Vérification unicité slug:', data.slug);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const slugExists = await this.categoryRepository.isSlugUnique(data.slug);
      console.log('slugExists:', slugExists);
      if (!slugExists) {
        throw new AppError(
          'Une catégorie avec ce slug existe déjà',
          ResponseCodes.CATEGORY_SLUG_EXISTS,
          409
        );
      }

      // Vérifier la référence circulaire si parent_id
      if (data.parent_id) {
        console.log('Vérification parent_id:', data.parent_id);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const parentExists = await this.categoryRepository.exists(data.parent_id);
        console.log('parentExists:', parentExists);
        if (!parentExists) {
          throw new AppError(
            "La catégorie parente n'existe pas",
            ResponseCodes.CATEGORY_PARENT_NOT_FOUND,
            400
          );
        }
      }

      console.log('Création de la catégorie...');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const category = await this.categoryRepository.create(data);
      console.log('Catégorie créée:', category);

      // Invalider le cache des catégories
      await this.invalidateCategoryCache();

      return successResponse(category, generateCategoryLinks(category));
    } catch (error) {
      console.error('Erreur dans createCategory:', error);
      throw error;
    }
  }

  async updateCategory(id: number, data: UpdateCategoryData) {
    // Vérifier que la catégorie existe
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingCategory = (await this.categoryRepository.findById(id, true)) as any;
    if (!existingCategory) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    // Validation des données
    await this.validateCategoryData(data, id);

    // Vérifier l'unicité du slug si modifié
    if (data.slug && data.slug !== existingCategory.slug) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const slugExists = await this.categoryRepository.isSlugUnique(data.slug, id);
      if (!slugExists) {
        throw new AppError(
          'Une catégorie avec ce slug existe déjà',
          ResponseCodes.CATEGORY_SLUG_EXISTS,
          409
        );
      }
    }

    // Vérifier la référence circulaire si parent_id modifié
    if (data.parent_id !== undefined && data.parent_id !== existingCategory.parent_id) {
      if (data.parent_id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const parentExists = await this.categoryRepository.exists(data.parent_id);
        if (!parentExists) {
          throw new AppError(
            "La catégorie parente n'existe pas",
            ResponseCodes.CATEGORY_PARENT_NOT_FOUND,
            400
          );
        }

        // Vérifier qu'on ne crée pas de cycle
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const hasCircularRef = await this.categoryRepository.checkCircularReference(
          id,
          data.parent_id
        );
        if (hasCircularRef) {
          throw new AppError(
            'Cette assignation créerait une boucle infinie dans la hiérarchie',
            ResponseCodes.CATEGORY_CYCLE_DETECTED,
            400
          );
        }
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.update(id, data);

    // Invalider le cache des catégories
    await this.invalidateCategoryCache();

    return successResponse(category, generateCategoryLinks(category));
  }

  async softDeleteCategory(id: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    if (category.deleted_at) {
      throw new AppError(
        'Cette catégorie est déjà supprimée',
        ResponseCodes.CATEGORY_ALREADY_DELETED,
        409
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const deletedCategory = await this.categoryRepository.softDelete(id);

    return successResponse(
      deletedCategory,
      generateDeletedCategoryLinks(deletedCategory),
      'Catégorie supprimée avec succès'
    );
  }

  async restoreCategory(id: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id, true);
    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    if (!category.deleted_at) {
      throw new AppError(
        "Cette catégorie n'est pas supprimée",
        ResponseCodes.CATEGORY_NOT_DELETED,
        409
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const restoredCategory = await this.categoryRepository.restore(id);

    return successResponse(
      restoredCategory,
      generateCategoryLinks(restoredCategory),
      'Catégorie restaurée avec succès'
    );
  }

  async permanentlyDeleteCategory(id: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id, true);
    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    // Vérifier qu'aucun produit n'est associé
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const hasProducts = await this.categoryRepository.hasProducts(id);
    if (hasProducts) {
      throw new AppError(
        'Impossible de supprimer définitivement cette catégorie car elle contient des produits',
        ResponseCodes.CATEGORY_HAS_PRODUCTS,
        409
      );
    }

    // Supprimer l'image Cloudinary si elle existe
    if (category.image) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const publicId = CloudinaryService.extractPublicId(category.image);
      if (publicId) {
        await CloudinaryService.deleteImage(publicId);
      }
    }

    await this.categoryRepository.permanentlyDelete(id);

    return successResponse(null, undefined, 'Catégorie supprimée définitivement');
  }

  async toggleCategoryStatus(id: number, isActive: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const updatedCategory = await this.categoryRepository.toggleActive(id, isActive);

    // Invalider le cache des catégories
    await this.invalidateCategoryCache();

    return successResponse(updatedCategory, generateCategoryLinks(updatedCategory));
  }

  /**
   * Invalide le cache des catégories
   */
  private async invalidateCategoryCache() {
    // Invalider tous les caches de catégories publiques
    await redisService.del('categories:public:20');
    await redisService.del('categories:public:50');
    await redisService.del('categories:public:100');
  }

  async uploadCategoryImage(id: number, file: Express.Multer.File) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new AppError(
        "La catégorie demandée n'existe pas",
        ResponseCodes.CATEGORY_NOT_FOUND,
        404
      );
    }

    // Validation du fichier
    CloudinaryService.validateImageFile(file);

    try {
      // Supprimer l'ancienne image si elle existe
      if (category.image) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const oldPublicId = CloudinaryService.extractPublicId(category.image);
        if (oldPublicId) {
          await CloudinaryService.deleteImage(oldPublicId);
        }
      }

      // Upload de la nouvelle image
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const imageUrl = await CloudinaryService.uploadCategoryImage(file, category.name);

      // Mettre à jour la catégorie
      await this.categoryRepository.update(id, { image: imageUrl });

      return successResponse(
        { image_url: imageUrl },
        { category: { href: `/api/v1/categories/${id}` } }
      );
    } catch (error) {
      throw new AppError(
        "Erreur lors du téléchargement de l'image",
        ResponseCodes.IMAGE_UPLOAD_FAILED,
        500
      );
    }
  }

  private async executeBulkOperation(
    categoryIds: number[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    operation: (category: any, id: number) => Promise<void>,
    includeDeleted = false
  ) {
    const results: BulkOperationResult['results'] = [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let successCount = 0;

    for (const id of categoryIds) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const category = await this.categoryRepository.findById(id, includeDeleted);
        if (!category) {
          results.push({ category_id: id, success: false, error: 'Catégorie non trouvée' });
          continue;
        }

        await operation(category, id);
        results.push({ category_id: id, success: true });
        successCount++;
      } catch (error: any) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const errorMessage = error.message || "Erreur lors de l'opération";
        results.push({ category_id: id, success: false, error: errorMessage });
      }
    }

    return bulkOperationResponse(successCount, categoryIds.length - successCount, results);
  }

  async bulkActivateCategories(categoryIds: number[]) {
    return this.executeBulkOperation(categoryIds, async (category, id) => {
      await this.categoryRepository.toggleActive(id, true);
    });
  }

  async bulkDeactivateCategories(categoryIds: number[]) {
    return this.executeBulkOperation(categoryIds, async (category, id) => {
      await this.categoryRepository.toggleActive(id, false);
    });
  }

  async bulkSoftDeleteCategories(categoryIds: number[]) {
    return this.executeBulkOperation(categoryIds, async (category, id) => {
      if (category.deleted_at) {
        throw new Error('Catégorie déjà supprimée');
      }
      await this.categoryRepository.softDelete(id);
    });
  }

  async bulkRestoreCategories(categoryIds: number[]) {
    return this.executeBulkOperation(
      categoryIds,
      async (category, id) => {
        if (!category.deleted_at) {
          throw new Error('Catégorie non supprimée');
        }
        await this.categoryRepository.restore(id);
      },
      true // includeDeleted
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private async validateCategoryData(
    data: Partial<CreateCategoryData & UpdateCategoryData>,
    _excludeId?: number
  ) {
    const errors: Record<string, string[]> = {};

    // Validation du nom
    if (data.name !== undefined) {
      if (!data.name || data.name.trim().length === 0) {
        errors.name = ['Le nom de la catégorie est requis'];
      } else if (data.name.length > 100) {
        errors.name = ['Le nom ne peut pas dépasser 100 caractères'];
      }
    }

    // Validation du slug
    if (data.slug !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const slugRegex = /^[a-z0-9-]+$/;
      if (!data.slug || data.slug.trim().length === 0) {
        errors.slug = ['Le slug est requis'];
      } else if (!slugRegex.test(data.slug)) {
        errors.slug = ['Le slug ne peut contenir que des lettres minuscules, chiffres et tirets'];
      }
    }

    // Validation de la description
    if (data.description !== undefined && data.description && data.description.length > 500) {
      errors.description = ['La description ne peut pas dépasser 500 caractères'];
    }

    // Validation de l'icône
    if (data.icon !== undefined) {
      // Mapping des noms français vers les icônes Remix
      const iconMapping: Record<string, string> = {
        'Panier': 'ri-shopping-basket-line',
        'Carotte': 'ri-carrot-line',
        'Gateau': 'ri-cake-3-line',
        'Vin': 'ri-goblet-line',
        'Ustensiles': 'ri-restaurant-line',
        'Cafe': 'ri-cup-line',
        'Refrigerateur': 'ri-fridge-line',
        'Sante': 'ri-heart-pulse-line',
        'Pomme': 'ri-apple-line',
        'Feuille': 'ri-leaf-line',
        'Biere': 'ri-beer-line',
        'Pain': 'ri-bread-line',
        'Crevettes': 'ri-shrimp-line',
        'Soupe': 'ri-soup-line',
        'Poulet': 'ri-bird-line',
        'Poisson': 'ri-footprint-line',
        'Salade': 'ri-leaf-line',
        'Lait': 'ri-drop-line',
        'Fromage': 'ri-cheese-line',
        'Oeuf': 'ri-egg-line',
        'Biscuit': 'ri-cookie-line',
        'Restaurant': 'ri-restaurant-line',
        'Pizza': 'ri-pizza-line',
        'Sandwich': 'ri-bread-line',
        'Croissant': 'ri-bread-line',
        'Poubelle': 'ri-delete-bin-line',
        'Piment': 'ri-fire-line',
        'Epice': 'ri-seedling-line',
        'FruitsDeMer': 'ri-shrimp-line',
      };
      
      // Convertir le nom français en icône Remix si nécessaire
      const iconValue = iconMapping[data.icon] || data.icon;
      
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validIcons = [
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
        'ri-bread-line',
        'ri-carrot-line',
        'ri-shrimp-line',
        'ri-soup-line',
        'ri-bird-line',
        'ri-footprint-line',
        'ri-drop-line',
        'ri-cheese-line',
        'ri-egg-line',
        'ri-cookie-line',
        'ri-pizza-line',
        'ri-delete-bin-line',
        'ri-fire-line',
        'ri-seedling-line',
      ];
      if (!validIcons.includes(iconValue)) {
        errors.icon = ['Icône sélectionnée invalide'];
      } else {
        // Utiliser l'icône convertie
        data.icon = iconValue;
      }
    }

    // Validation de la couleur
    if (data.color !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validColors = [
        'from-orange-500 to-orange-600',
        'from-green-500 to-green-600',
        'from-blue-500 to-blue-600',
        'from-red-500 to-red-600',
        'from-purple-500 to-purple-600',
        'from-cyan-500 to-cyan-600',
        'from-indigo-500 to-indigo-600',
        'from-emerald-500 to-emerald-600',
        'from-amber-500 to-amber-600',
        'from-pink-500 to-pink-600',
      ];
      if (!validColors.includes(data.color)) {
        errors.color = ['Couleur sélectionnée invalide'];
      }
    }

    // Validation de l'ordre d'affichage
    if (data.display_order !== undefined) {
      if (typeof data.display_order !== 'number' || data.display_order < 0) {
        errors.display_order = ["L'ordre d'affichage doit être un nombre positif"];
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
}
