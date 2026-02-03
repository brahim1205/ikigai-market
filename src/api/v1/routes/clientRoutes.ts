import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { authenticate } from '../../../core/middlewares/auth';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const userController = new UserController();

// Middleware d'authentification requis pour toutes les routes client
router.use(authenticate);

/**
 * @swagger
 * /api/v1/client/profile:
 *   get:
 *     summary: Récupérer le profil du client connecté
 *     tags: [Client]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil client récupéré avec succès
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
 *                     id:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     full_name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *                     created_at:
 *                       type: string
 *                     order_count:
 *                       type: integer
 *                     total_spent:
 *                       type: number
 */
router.get('/profile', userController.getUserProfile);

export default router;
