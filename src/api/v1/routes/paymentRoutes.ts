import { Router } from 'express';
import { PaymentController } from '../controllers/paymentController';
import { authenticate } from '../../../core/middlewares/auth';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const paymentController = new PaymentController();

// Route publique pour les callbacks PayTech (pas d'authentification)
router.post('/callback', paymentController.handleCallback);

// Middleware d'authentification requis pour toutes les autres routes
router.use(authenticate);

/**
 * @swagger
 * /api/v1/payments/initialize:
 *   post:
 *     summary: Initialiser un paiement
 *     tags: [Paiements]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *               - payment_method
 *             properties:
 *               order_id:
 *                 type: string
 *                 description: ID de la commande
 *               payment_method:
 *                 type: string
 *                 enum: [orange_money, wave, cash_on_delivery]
 *                 description: Méthode de paiement
 *               return_url:
 *                 type: string
 *                 description: URL de retour après paiement
 *               cancel_url:
 *                 type: string
 *                 description: URL d'annulation
 *     responses:
 *       200:
 *         description: Paiement initialisé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     payment_url:
 *                       type: string
 *                       description: URL de paiement PayDunya
 *                     token:
 *                       type: string
 *                       description: Token de paiement
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Commande non trouvée
 */
// Routes pour les utilisateurs authentifiés
router.post('/initialize', paymentController.initializePayment);

/**
 * @swagger
 * /api/v1/payments/status/{orderId}:
 *   get:
 *     summary: Vérifier le statut d'un paiement
 *     tags: [Paiements]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la commande
 *     responses:
 *       200:
 *         description: Statut du paiement
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       enum: [pending, processing, completed, failed, cancelled, refunded]
 *                     transaction_id:
 *                       type: string
 *                     payment_method:
 *                       type: string
 *       404:
 *         description: Commande non trouvée
 */
router.get('/status/:orderId', paymentController.checkPaymentStatus);

export default router;
