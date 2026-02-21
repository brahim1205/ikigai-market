import { Router } from 'express';
import { CampaignController } from '../controllers/campaignController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const campaignController = new CampaignController();

// Route publique pour la home (pas d'auth)
router.get('/public/home', campaignController.getPublicHomeCampaigns);

// Middleware d'authentification + autorisation admin requis pour toutes les routes
router.use(authenticate);
router.use(authorize('admin'));

/**
 * @swagger
 * /api/v1/campaigns:
 *   get:
 *     summary: Récupérer la liste des campagnes avec statistiques
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Numéro de page
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Nombre d'éléments par page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, scheduled, sent, cancelled]
 *         description: Filtrer par statut
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [email, sms, push, social]
 *         description: Filtrer par type
 *     responses:
 *       200:
 *         description: Liste des campagnes récupérée avec succès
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
 *                     campaigns:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           type:
 *                             type: string
 *                           status:
 *                             type: string
 *                           sent_count:
 *                             type: integer
 *                           opened_count:
 *                             type: integer
 *                           clicked_count:
 *                             type: integer
 *                           created_at:
 *                             type: string
 *                     stats:
 *                       type: object
 *                       properties:
 *                         totalCampaigns:
 *                           type: integer
 *                         activeCampaigns:
 *                           type: integer
 *                         totalSent:
 *                           type: integer
 *                         averageOpenRate:
 *                           type: number
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         total_pages:
 *                           type: integer
 *                         has_next:
 *                           type: boolean
 *                         has_prev:
 *                           type: boolean
 */
router.get('/', campaignController.getCampaigns);

/**
 * @swagger
 * /api/v1/campaigns/stats:
 *   get:
 *     summary: Récupérer les statistiques générales des campagnes
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques des campagnes récupérées avec succès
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
 *                     totalCampaigns:
 *                       type: integer
 *                     activeCampaigns:
 *                       type: integer
 *                     totalSent:
 *                       type: integer
 *                     averageOpenRate:
 *                       type: number
 */
router.get('/stats', campaignController.getCampaignStats);

/**
 * @swagger
 * /api/v1/campaigns:
 *   post:
 *     summary: Créer une nouvelle campagne
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - type
 *               - target_audience
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nom de la campagne
 *               type:
 *                 type: string
 *                 enum: [email, sms, push, social]
 *                 description: Type de campagne
 *               status:
 *                 type: string
 *                 enum: [draft, scheduled, sent]
 *                 default: draft
 *                 description: Statut de la campagne
 *               subject:
 *                 type: string
 *                 description: Sujet (pour email/SMS)
 *               content:
 *                 type: string
 *                 description: Contenu (pour email)
 *               target_audience:
 *                 type: string
 *                 enum: [all, active, inactive, new, loyal]
 *                 description: Audience cible
 *               scheduled_at:
 *                 type: string
 *                 format: date-time
 *                 description: Date de programmation (optionnel)
 *     responses:
 *       201:
 *         description: Campagne créée avec succès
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
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     status:
 *                       type: string
 *                     target_audience:
 *                       type: string
 *                     created_at:
 *                       type: string
 */
router.post('/', campaignController.createCampaign);

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   put:
 *     summary: Mettre à jour une campagne
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la campagne
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [email, sms, push, social]
 *               status:
 *                 type: string
 *                 enum: [draft, scheduled, sent, cancelled]
 *               subject:
 *                 type: string
 *               content:
 *                 type: string
 *               target_audience:
 *                 type: string
 *                 enum: [all, active, inactive, new, loyal]
 *               scheduled_at:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Campagne mise à jour avec succès
 */
router.put('/:id', campaignController.updateCampaign);

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   delete:
 *     summary: Supprimer une campagne
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la campagne
 *     responses:
 *       200:
 *         description: Campagne supprimée avec succès
 */
router.delete('/:id', campaignController.deleteCampaign);

/**
 * @swagger
 * /api/v1/campaigns/{id}/send:
 *   post:
 *     summary: Envoyer une campagne
 *     tags: [Campagnes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la campagne
 *     responses:
 *       200:
 *         description: Campagne envoyée avec succès
 */
router.post('/:id/send', campaignController.sendCampaign);

export default router;
