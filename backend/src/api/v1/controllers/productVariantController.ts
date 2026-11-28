import { Request, Response } from 'express';
import { BaseController } from './BaseController';
import { productVariantRepository } from '../repositories/productVariantRepository';
import { prisma } from '../../../core/prisma/client';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';

export class ProductVariantController extends BaseController {
  /**
   * GET /api/v1/products/:productId/variants
   * Récupère tous les variants d'un produit
   */
  getVariants = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);

      if (isNaN(productId)) {
        throw new AppError('ID de produit invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const variants = await productVariantRepository.findByProductId(productId);
      
      this.success(res, variants);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * GET /api/v1/products/:productId/variants/options
   * Récupère les options disponibles (couleurs, tailles, poids)
   */
  getOptions = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);

      if (isNaN(productId)) {
        throw new AppError('ID de produit invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const options = await productVariantRepository.getAvailableOptions(productId);
      
      this.success(res, options);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * GET /api/v1/products/:productId/variants/:id
   * Récupère un variant par ID
   */
  getVariantById = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        throw new AppError('ID de variant invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const variant = await productVariantRepository.findById(id);

      if (!variant) {
        throw new AppError('Variant non trouvé', ResponseCodes.NOT_FOUND);
      }

      this.success(res, variant);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * POST /api/v1/products/:productId/variants
   * Crée un nouveau variant
   */
  createVariant = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);

      if (isNaN(productId)) {
        throw new AppError('ID de produit invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const product = await prisma.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new AppError('Produit non trouvé', ResponseCodes.NOT_FOUND);
      }

      const { color, size, weight, price, original_price, stock, sku, image } = req.body;

      const existing = await productVariantRepository.findByOptions(
        productId,
        color,
        size,
        weight
      );

      if (existing) {
        throw new AppError(
          'Un variant avec ces options existe déjà',
          ResponseCodes.VALIDATION_ERROR
        );
      }

      const variant = await productVariantRepository.create({
        product_id: productId,
        color,
        size,
        weight,
        price,
        original_price,
        stock,
        sku,
        image,
      });

      await prisma.product.update({
        where: { id: productId },
        data: { has_variants: true },
      });

      this.created(res, variant);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * POST /api/v1/products/:productId/variants/bulk
   * Crée plusieurs variants en une fois
   */
  createBulkVariants = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);

      if (isNaN(productId)) {
        throw new AppError('ID de produit invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const product = await prisma.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new AppError('Produit non trouvé', ResponseCodes.NOT_FOUND);
      }

      const { variants } = req.body;

      if (!Array.isArray(variants) || variants.length === 0) {
        throw new AppError(
          'Tableau de variants requis',
          ResponseCodes.VALIDATION_ERROR
        );
      }

      const variantsData = variants.map((v: any) => ({
        product_id: productId,
        color: v.color,
        size: v.size,
        weight: v.weight,
        price: v.price,
        original_price: v.original_price,
        stock: v.stock,
        sku: v.sku,
        image: v.image,
      }));

      const count = await productVariantRepository.createMany(variantsData);

      await prisma.product.update({
        where: { id: productId },
        data: { has_variants: true },
      });

      this.created(res, { created: count, message: `${count} variants créés` });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * PUT /api/v1/products/:productId/variants/:id
   * Met à jour un variant
   */
  updateVariant = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        throw new AppError('ID de variant invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const { color, size, weight, price, original_price, stock, sku, image, is_active } =
        req.body;

      const variant = await productVariantRepository.update(id, {
        color,
        size,
        weight,
        price,
        original_price,
        stock,
        sku,
        image,
        is_active,
      });

      this.success(res, variant);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * DELETE /api/v1/products/:productId/variants/:id
   * Supprime un variant
   */
  deleteVariant = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        throw new AppError('ID de variant invalide', ResponseCodes.VALIDATION_ERROR);
      }

      await productVariantRepository.delete(id);

      this.success(res, { message: 'Variant supprimé' });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * DELETE /api/v1/products/:productId/variants
   * Supprime tous les variants d'un produit
   */
  deleteAllVariants = async (req: Request, res: Response): Promise<void> => {
    try {
      const productId = parseInt(req.params.productId);

      if (isNaN(productId)) {
        throw new AppError('ID de produit invalide', ResponseCodes.VALIDATION_ERROR);
      }

      const count = await productVariantRepository.deleteByProductId(productId);

      await prisma.product.update({
        where: { id: productId },
        data: { has_variants: false },
      });

      this.success(res, { deleted: count, message: `${count} variants supprimés` });
    } catch (error) {
      this.handleError(error, res);
    }
  };
}

export const productVariantController = new ProductVariantController();
