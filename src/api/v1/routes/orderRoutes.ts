import { Router } from 'express';
import { OrderController } from '../controllers/orderController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const orderController = new OrderController();

// Middleware d'authentification requis pour toutes les routes
router.use(authenticate);

/**
 * @swagger
 * /api/v1/orders/my-orders:
 *   get:
 *     summary: Récupérer mes commandes
 *     tags: [Commandes]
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
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, shipped, delivered, cancelled]
 *     responses:
 *       200:
 *         description: Liste de mes commandes
 */
// Routes utilisateur uniquement
router.get('/my-orders', orderController.getMyOrders);

/**
 * @swagger
 * /api/v1/orders/{id}:
 *   get:
 *     summary: Récupérer une commande par ID (propriétaire)
 *     tags: [Commandes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Détails de la commande
 *       404:
 *         description: Commande non trouvée
 */
// Route pour récupérer une commande par ID (utilisateur connecté - propre commande)
router.get('/:id', orderController.getOrderById);

/**
 * @swagger
 * /api/v1/orders:
 *   post:
 *     summary: Créer une nouvelle commande
 *     tags: [Commandes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *               - payment_method
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - product_id
 *                     - quantity
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *               payment_method:
 *                 type: string
 *                 enum: [orange_money, wave, cash_on_delivery]
 *               delivery_address:
 *                 type: string
 *               delivery_notes:
 *                 type: string
 *               promo_code:
 *                 type: string
 *     responses:
 *       201:
 *         description: Commande créée
 */
router.post('/', orderController.createOrder);

// ============================================
// Routes ADMIN uniquement - nécessitent le rôle admin
// ============================================
const adminRouter = Router();
adminRouter.use(authorize('admin'));

/**
 * @swagger
 * /api/v1/orders:
 *   get:
 *     summary: Récupérer toutes les commandes (Admin)
 *     tags: [Commandes Admin]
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
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, processing, shipped, delivered, cancelled]
 *       - in: query
 *         name: payment_status
 *         schema:
 *           type: string
 *           enum: [pending, processing, completed, failed, cancelled, refunded]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Liste des commandes
 */
// Routes admin uniquement (nécessitent le rôle admin)
adminRouter.get('/', orderController.getOrders);

/**
 * @swagger
 * /api/v1/orders/stats:
 *   get:
 *     summary: Statistiques des commandes (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques des commandes
 */
adminRouter.get('/stats', orderController.getOrderStats);

/**
 * @swagger
 * /api/v1/orders/{id}:
 *   get:
 *     summary: Récupérer une commande par ID (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Détails de la commande
 *       404:
 *         description: Commande non trouvée
 */
adminRouter.get('/:id', orderController.getOrderById);

/**
 * @swagger
 * /api/v1/orders/{id}/status:
 *   patch:
 *     summary: Mettre à jour le statut d'une commande (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, processing, shipped, delivered, cancelled]
 *     responses:
 *       200:
 *         description: Statut de la commande mis à jour
 */
adminRouter.patch('/:id/status', orderController.updateOrderStatus);
adminRouter.patch('/:id/payment-status', orderController.updatePaymentStatus);

/**
 * @swagger
 * /api/v1/orders/{id}/payment-status:
 *   patch:
 *     summary: Mettre à jour le statut de paiement (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - payment_status
 *             properties:
 *               payment_status:
 *                 type: string
 *                 enum: [pending, processing, completed, failed, cancelled, refunded]
 *               transaction_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Statut de paiement mis à jour
 */
adminRouter.patch('/:id/payment-status', orderController.updatePaymentStatus);
adminRouter.patch('/:id/payment-status', orderController.updatePaymentStatus);

/**
 * @swagger
 * /api/v1/orders/{id}/delivery:
 *   patch:
 *     summary: Mettre à jour les informations de livraison (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               delivery_latitude:
 *                 type: number
 *               delivery_longitude:
 *                 type: number
 *               delivery_address:
 *                 type: string
 *               delivery_notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Informations de livraison mises à jour
 */
adminRouter.patch('/:id/delivery', orderController.updateDeliveryInfo);

/**
 * @swagger
 * /api/v1/orders/{id}:
 *   delete:
 *     summary: Supprimer une commande (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Commande supprimée
 */
adminRouter.delete('/:id', orderController.deleteOrder);

/**
 * @swagger
 * /api/v1/orders/bulk/status:
 *   post:
 *     summary: Mettre à jour le statut de plusieurs commandes (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ids
 *               - status
 *             properties:
 *               ids:
 *                 type: array
 *                 items:
 *                   type: string
 *               status:
 *                 type: string
 *                 enum: [pending, processing, shipped, delivered, cancelled]
 *     responses:
 *       200:
 *         description: Statuts des commandes mis à jour
 */
// Routes bulk admin
adminRouter.post('/bulk/status', orderController.bulkUpdateOrderStatus);

/**
 * @swagger
 * /api/v1/orders/bulk/delete:
 *   post:
 *     summary: Supprimer plusieurs commandes (Admin)
 *     tags: [Commandes Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ids
 *             properties:
 *               ids:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Commandes supprimées
 */
adminRouter.post('/bulk/delete', orderController.bulkDeleteOrders);

// Montage du router admin
router.use('/', adminRouter);

export default router;
