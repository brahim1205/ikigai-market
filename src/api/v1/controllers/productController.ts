import { Request, Response } from 'express';
import { ProductService } from '../services/productService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  bulkOperationSchema,
  toggleStatusSchema,
  bulkChangeCategorySchema,
  bulkUpdateStockSchema,
  uploadProductImageSchema,
} from '../validators/productValidators';

export class ProductController {
  private productService: ProductService;

  constructor() {
    this.productService = new ProductService();
  }

  // GET /api/v1/products
  getProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = productQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        search: queryResult.data.search,
        category_id: queryResult.data.category_id,
        is_active: queryResult.data.is_active,
        min_price: queryResult.data.min_price,
        max_price: queryResult.data.max_price,
        min_stock: queryResult.data.min_stock,
        max_stock: queryResult.data.max_stock,
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.getProducts(
        filters,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/products (version publique - seulement produits actifs)
  getPublicProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = productQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // Pour les clients, forcer is_active=true
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        search: queryResult.data.search,
        category_id: queryResult.data.category_id,
        is_active: true, // Uniquement les produits actifs
        min_price: queryResult.data.min_price,
        max_price: queryResult.data.max_price,
        min_stock: queryResult.data.min_stock,
        max_stock: queryResult.data.max_stock,
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.getProducts(
        filters,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/products/public/:id (version publique - seulement produits actifs)
  getPublicProductById = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.getPublicProductById(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/products/stats
  getProductStats = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.getProductStats();
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/products/:id
  getProductById = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.getProductById(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products
  createProduct = async (req: Request, res: Response) => {
    try {
      // For FormData, parse the body fields
      // Helper function to parse French number format (comma as decimal separator)
      const parseFrenchNumber = (value: any): number | undefined => {
        if (value === undefined || value === null || value === '') return undefined;
        if (typeof value === 'number') return value;
        // Replace comma with dot for French format
        const normalized = value.toString().replace(',', '.');
        const parsed = Number.parseFloat(normalized);
        return isNaN(parsed) ? undefined : parsed;
      };

      const productData = {
        name: req.body.name,
        description: req.body.description || undefined,
        price: parseFrenchNumber(req.body.price),
        original_price: parseFrenchNumber(req.body.original_price),
        discount: parseFrenchNumber(req.body.discount),
        category_id: req.body.category_id ? parseInt(req.body.category_id) : undefined,
        unit: req.body.unit,
        stock: parseFrenchNumber(req.body.stock) ? parseInt(req.body.stock.toString().replace(',', '.')) : 0,
        is_active: req.body.is_active === 'true',
        images: req.files as Express.Multer.File[], // Images from multer
      };

      // DEBUG: Log received files
      console.log('[ProductController] Files received:', req.files ? (req.files as Express.Multer.File[]).length : 0);
      if (req.files && (req.files as Express.Multer.File[]).length > 0) {
        (req.files as Express.Multer.File[]).forEach((file, i) => {
          console.log(`[ProductController] File ${i}:`, file.originalname, 'Size:', file.size, 'Buffer:', file.buffer?.length);
        });
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = createProductSchema.safeParse(productData);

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
      const result = await this.productService.createProduct(validationResult.data);
      res.status(201).json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PUT /api/v1/products/:id
  updateProduct = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = updateProductSchema.safeParse(req.body);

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
      const result = await this.productService.updateProduct(id, validationResult.data);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/products/:id
  deleteProduct = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.deleteProduct(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/products/:id/status
  toggleProductStatus = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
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
      const result = await this.productService.toggleProductStatus(
        id,
        validationResult.data.is_active
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/:id/images
  uploadProductImage = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      if (!req.file) {
        throw new AppError('Aucun fichier image fourni', ResponseCodes.BAD_REQUEST, 400);
      }

      // Validation des paramètres de requête
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = uploadProductImageSchema.safeParse(req.query);
      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.uploadProductImage(
        id,
        req.file,
        queryResult.data.is_main
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/products/:id/images/:imageId
  removeProductImage = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const productId = parseInt(req.params.id);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const imageId = parseInt(req.params.imageId);

      if (isNaN(productId) || isNaN(imageId)) {
        throw new AppError('IDs invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.removeProductImage(productId, imageId);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/products/:id/images/:imageId/main
  setMainImage = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const productId = parseInt(req.params.id);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const imageId = parseInt(req.params.imageId);

      if (isNaN(productId) || isNaN(imageId)) {
        throw new AppError('IDs invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.setMainImage(productId, imageId);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/bulk/activate
  bulkActivateProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de produits invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.bulkActivateProducts(
        validationResult.data.product_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/bulk/deactivate
  bulkDeactivateProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de produits invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.bulkDeactivateProducts(
        validationResult.data.product_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/bulk/delete
  bulkDeleteProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de produits invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.bulkDeleteProducts(
        validationResult.data.product_ids
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/bulk/change-category
  bulkChangeCategory = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkChangeCategorySchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError(
          'Données invalides pour le changement de catégorie',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.bulkChangeCategory(
        validationResult.data.product_ids,
        validationResult.data.category_id
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/products/bulk/update-stock
  bulkUpdateStock = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkUpdateStockSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError(
          'Données invalides pour la mise à jour du stock',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.productService.bulkUpdateStock(
        validationResult.data.product_ids,
        validationResult.data.stock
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
