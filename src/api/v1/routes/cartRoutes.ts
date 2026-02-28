import { Router } from 'express';
import { CartController } from '../controllers/cartController';
import { authenticate } from '../../../core/middlewares/auth';

const router = Router();
const cartController = new CartController();

// Toutes les routes du panier nécessitent une authentification
router.use(authenticate);

/**
 * @swagger
 * /api/v1/cart:
 *   get:
 *     summary: Récupérer le panier de l'utilisateur
 *     tags: [Panier]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des articles du panier
 */
router.get('/', cartController.getCart);

/**
 * @swagger
 * /api/v1/cart:
 *   post:
 *     summary: Ajouter un article au panier
 *     tags: [Panier]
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
 *               quantity:
 *                 type: integer
 *                 default: 1
 *     responses:
 *       201:
 *         description: Article ajouté au panier
 */
router.post('/', cartController.addToCart);

/**
 * @swagger
 * /api/v1/cart/{productId}:
 *   put:
 *     summary: Mettre à jour la quantité d'un article
 *     tags: [Panier]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - quantity
 *             properties:
 *               quantity:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Quantité mise à jour
 */
router.put('/:productId', cartController.updateCartItem);

/**
 * @swagger
 * /api/v1/cart/{productId}:
 *   delete:
 *     summary: Supprimer un article du panier
 *     tags: [Panier]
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
 *         description: Article supprimé du panier
 */
router.delete('/:productId', cartController.removeFromCart);

/**
 * @swagger
 * /api/v1/cart:
 *   delete:
 *     summary: Vider le panier
 *     tags: [Panier]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Panier vidé
 */
router.delete('/', cartController.clearCart);

export default router;
