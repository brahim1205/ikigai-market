import { Request, Response } from 'express';
import { prisma } from '../../../core/prisma/client';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { successResponse } from '../../../core/utils/responseFormatter';

export class CartController {
  // GET /api/v1/cart
  getCart = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;

      const cartItems = await prisma.cartItem.findMany({
        where: { user_id: userId },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              stock: true,
              is_active: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
      });

      // Filtrer les produits inactifs ou non disponibles
      const validItems = cartItems.filter(
        (item) => item.product?.is_active && item.product?.stock > 0
      );

      return res.json(successResponse(validItems));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/cart
  addToCart = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { product_id, quantity = 1, variant_color, variant_size, variant_weight } = req.body;

      if (!product_id) {
        throw new AppError('ID du produit requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // Vérifier que le produit existe et est actif
      const product = await prisma.product.findFirst({
        where: { id: product_id, is_active: true },
      });

      if (!product) {
        throw new AppError('Produit introuvable ou indisponible', ResponseCodes.NOT_FOUND, 404);
      }

      // Vérifier le stock
      if (product.stock < quantity) {
        throw new AppError(
          `Stock insuffisant. Disponible: ${product.stock}`,
          ResponseCodes.VALIDATION_ERROR,
          400
        );
      }

      // Vérifier si le produit avec les mêmes variantes est déjà dans le panier
      const existingItem = await prisma.cartItem.findFirst({
        where: { 
          user_id: userId, 
          product_id,
          variant_color: variant_color || null,
          variant_size: variant_size || null,
          variant_weight: variant_weight || null,
        },
      });

      let cartItem;
      if (existingItem) {
        // Mettre à jour la quantité
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > product.stock) {
          throw new AppError(
            `Stock insuffisant. Disponible: ${product.stock}`,
            ResponseCodes.VALIDATION_ERROR,
            400
          );
        }

        cartItem = await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQuantity, updated_at: new Date() },
        });
      } else {
        // Créer un nouvel article
        cartItem = await prisma.cartItem.create({
          data: {
            user_id: userId,
            product_id,
            product_name: product.name,
            product_price: product.price,
            product_image: product.image || '',
            product_category: '',
            product_unit: product.unit || 'pièce',
            quantity,
            variant_color: variant_color || null,
            variant_size: variant_size || null,
            variant_weight: variant_weight || null,
          },
        });
      }

      return res.status(201).json(successResponse(cartItem));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PUT /api/v1/cart/:productId
  updateCartItem = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { productId } = req.params;
      const { quantity } = req.body;

      if (!quantity || quantity < 1) {
        throw new AppError('Quantité invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      const existingItem = await prisma.cartItem.findFirst({
        where: { user_id: userId, product_id: parseInt(productId) },
      });

      if (!existingItem) {
        throw new AppError('Article non trouvé dans le panier', ResponseCodes.NOT_FOUND, 404);
      }

      // Vérifier le stock
      const product = await prisma.product.findFirst({
        where: { id: parseInt(productId), is_active: true },
      });

      if (!product || product.stock < quantity) {
        throw new AppError(
          `Stock insuffisant. Disponible: ${product?.stock || 0}`,
          ResponseCodes.VALIDATION_ERROR,
          400
        );
      }

      const cartItem = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity, updated_at: new Date() },
      });

      return res.json(successResponse(cartItem));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/cart/:productId
  removeFromCart = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { productId } = req.params;

      const existingItem = await prisma.cartItem.findFirst({
        where: { user_id: userId, product_id: parseInt(productId) },
      });

      if (!existingItem) {
        throw new AppError('Article non trouvé dans le panier', ResponseCodes.NOT_FOUND, 404);
      }

      await prisma.cartItem.delete({
        where: { id: existingItem.id },
      });

      return res.json(successResponse(null, undefined, 'Article supprimé du panier'));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/cart
  clearCart = async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;

      await prisma.cartItem.deleteMany({
        where: { user_id: userId },
      });

      return res.json(successResponse(null, undefined, 'Panier vidé'));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError(error: any, res: Response) {
    if (error instanceof AppError) {
      res.status(error.statusCode || 500).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      });
    } else {
      console.error('Erreur panier:', error);
      res.status(500).json({
        success: false,
        error: {
          code: ResponseCodes.INTERNAL_SERVER_ERROR,
          message: 'Une erreur inattendue est survenue',
        },
      });
    }
  }
}
