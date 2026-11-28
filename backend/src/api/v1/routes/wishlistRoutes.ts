import { Router } from 'express';
import { WishlistRepository } from '../repositories/wishlistRepository';
import { authenticate } from '../../../core/middlewares/auth';
import { prisma } from '../../../core/prisma/client';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { successResponse, paginatedResponse } from '../../../core/utils/responseFormatter';

const router = Router();
const wishlistRepository = new WishlistRepository();

// Toutes les routes de wishlist nécessitent une authentification
router.use(authenticate);

/**
 * @swagger
 * /api/v1/wishlist:
 *   get:
 *     summary: Récupérer la wishlist de l'utilisateur
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Liste des articles de la wishlist
 */
router.get('/', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await wishlistRepository.findByUser(userId, page, limit);
    
    res.json(paginatedResponse(result.items, result.pagination, {}));
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/v1/wishlist:
 *   post:
 *     summary: Ajouter un produit à la wishlist
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - product_id
 *             properties:
 *               product_id:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Produit ajouté à la wishlist
 */
router.post('/', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const { product_id } = req.body;

    if (!product_id) {
      throw new AppError('ID du produit requis', ResponseCodes.BAD_REQUEST, 400);
    }

    // Vérifier que le produit existe
    const product = await prisma.product.findFirst({
      where: { id: product_id, is_active: true },
    });

    if (!product) {
      throw new AppError('Produit introuvable ou indisponible', ResponseCodes.NOT_FOUND, 404);
    }

    // Vérifier si le produit est déjà dans la wishlist
    const existingItem = await wishlistRepository.findByUserAndProduct(userId, product_id);
    if (existingItem) {
      throw new AppError('Ce produit est déjà dans votre wishlist', ResponseCodes.VALIDATION_ERROR, 400);
    }

    // Ajouter à la wishlist
    const wishlistItem = await wishlistRepository.create({
      user_id: userId,
      product_id,
    });

    res.status(201).json(successResponse(wishlistItem));
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/v1/wishlist/{productId}:
 *   delete:
 *     summary: Retirer un produit de la wishlist
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Produit retiré de la wishlist
 */
router.delete('/:productId', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const productId = parseInt(req.params.productId);

    await wishlistRepository.delete(userId, productId);

    res.json(successResponse(null, undefined, 'Produit retiré de la wishlist'));
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/v1/wishlist/check/{productId}:
 *   get:
 *     summary: Vérifier si un produit est dans la wishlist
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Résultat de la vérification
 */
router.get('/check/:productId', async (req, res, next) => {
  try {
    const userId = (req as any).user.id;
    const productId = parseInt(req.params.productId);

    const existingItem = await wishlistRepository.findByUserAndProduct(userId, productId);

    res.json(successResponse({ in_wishlist: !!existingItem }));
  } catch (error) {
    next(error);
  }
});

export default router;
