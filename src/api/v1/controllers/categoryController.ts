import { Request, Response } from 'express';
import { CategoryService } from '../services/categoryService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryQuerySchema,
  bulkOperationSchema,
  toggleStatusSchema,
} from '../validators/categoryValidators';

export class CategoryController {
  private categoryService: CategoryService;

  constructor() {
    this.categoryService = new CategoryService();
  }

  // GET /api/v1/categories/public
  getPublicCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = categoryQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // Pour les clients, on force is_active=true et include_deleted=false
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        search: queryResult.data.search,
        parent_id: queryResult.data.parent_id,
        is_active: true, // Uniquement les catégories actives
        include_deleted: false, // Pas de catégories supprimées
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.getCategories(
        filters,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/categories
  getCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = categoryQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        search: queryResult.data.search,
        parent_id: queryResult.data.parent_id,
        is_active: queryResult.data.is_active,
        include_deleted: queryResult.data.include_deleted,
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.getCategories(
        filters,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/categories/stats
  getCategoryStats = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.getCategoryStats();
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/categories/:id
  getCategoryById = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.getCategoryById(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories
  createCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = createCategorySchema.safeParse(req.body);

      if (!validationResult.success) {
        const errors: Record<string, string[]> = {};
        validationResult.error.issues.forEach((err) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const field = err.path.join('.');
          if (!errors[field]) errors[field] = [];
          errors[field].push(err.message);
        });

        throw new AppError(
          'Les données fournies sont invalides',
          ResponseCodes.VALIDATION_ERROR,
          400,
          true,
          errors
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.createCategory(validationResult.data);
      res.status(201).json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PUT /api/v1/categories/:id
  updateCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = updateCategorySchema.safeParse(req.body);

      if (!validationResult.success) {
        const errors: Record<string, string[]> = {};
        validationResult.error.issues.forEach((err) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const field = err.path.join('.');
          if (!errors[field]) errors[field] = [];
          errors[field].push(err.message);
        });

        throw new AppError(
          'Les données fournies sont invalides',
          ResponseCodes.VALIDATION_ERROR,
          400,
          true,
          errors
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.updateCategory(id, validationResult.data);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/categories/:id
  deleteCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.softDeleteCategory(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/:id/restore
  restoreCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.restoreCategory(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/categories/:id/permanently-delete
  permanentlyDeleteCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      await this.categoryService.permanentlyDeleteCategory(id);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/categories/:id/status
  toggleCategoryStatus = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = toggleStatusSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError(
          'Données invalides pour le changement de statut',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.toggleCategoryStatus(
        id,
        validationResult.data.is_active
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/:id/image
  uploadCategoryImage = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de catégorie invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      if (!req.file) {
        throw new AppError('Aucun fichier image fourni', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.uploadCategoryImage(id, req.file);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/bulk/activate
  bulkActivateCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de catégories invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.bulkActivateCategories(
        validationResult.data.category_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/bulk/deactivate
  bulkDeactivateCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de catégories invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.bulkDeactivateCategories(
        validationResult.data.category_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/bulk/delete
  bulkDeleteCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de catégories invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.bulkSoftDeleteCategories(
        validationResult.data.category_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/categories/bulk/restore
  bulkRestoreCategories = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de catégories invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.categoryService.bulkRestoreCategories(
        validationResult.data.category_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError(error: any, res: Response) {
    if (error instanceof AppError) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const statusCode = error.statusCode || 500;
      const response: any = {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      };

      if (error.errors) {
        response.error.details = error.errors;
      }

      res.status(statusCode).json(response);
    } else {
      console.error('Erreur non gérée:', error);
      res.status(500).json({
        success: false,
        error: {
          code: ResponseCodes.INTERNAL_SERVER_ERROR,
          message: "Une erreur inattendue s'est produite",
        },
      });
    }
  }
}
