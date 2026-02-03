import { Router } from 'express';
import { CategoryController } from '../controllers/categoryController';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { uploadCategoryImage, validateImageUpload } from '../middlewares/uploadMiddleware';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const categoryController = new CategoryController();

/**
 * @swagger
 * /api/v1/categories/public:
 *   get:
 *     summary: Récupérer les catégories publiques
 *     tags: [Catégories]
 *     responses:
 *       200:
 *         description: Liste des catégories publiques
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       description:
 *                         type: string
 *                       icon:
 *                         type: string
 *                       color:
 *                         type: string
 *                       image:
 *                         type: string
 *                       display_order:
 *                         type: integer
 *                       is_active:
 *                         type: boolean
 *                       children:
 *                         type: array
 *                         items:
 *                           type: object
 */
// Routes publiques (accessibles sans authentification)
router.get('/public', categoryController.getPublicCategories);

// Middleware d'authentification et d'autorisation pour les routes admin
router.use(authenticate);
router.use(authorize('admin'));

/**
 * @swagger
 * /api/v1/categories:
 *   get:
 *     summary: Récupérer toutes les catégories (Admin)
 *     tags: [Catégories Admin]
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
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Liste des catégories
 */
router.get('/', categoryController.getCategories);

/**
 * @swagger
 * /api/v1/categories/stats:
 *   get:
 *     summary: Statistiques des catégories (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques des catégories
 */
router.get('/stats', categoryController.getCategoryStats);

/**
 * @swagger
 * /api/v1/categories/{id}:
 *   get:
 *     summary: Récupérer une catégorie par ID (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détails de la catégorie
 *       404:
 *         description: Catégorie non trouvée
 */
router.get('/:id', categoryController.getCategoryById);

/**
 * @swagger
 * /api/v1/categories:
 *   post:
 *     summary: Créer une nouvelle catégorie (Admin)
 *     tags: [Catégories Admin]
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
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *               description:
 *                 type: string
 *               icon:
 *                 type: string
 *               color:
 *                 type: string
 *               parent_id:
 *                 type: integer
 *               display_order:
 *                 type: integer
 *                 default: 0
 *     responses:
 *       201:
 *         description: Catégorie créée
 */
router.post('/', categoryController.createCategory);

/**
 * @swagger
 * /api/v1/categories/{id}:
 *   put:
 *     summary: Mettre à jour une catégorie (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *               description:
 *                 type: string
 *               icon:
 *                 type: string
 *               color:
 *                 type: string
 *               parent_id:
 *                 type: integer
 *               display_order:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Catégorie mise à jour
 */
router.put('/:id', categoryController.updateCategory);

/**
 * @swagger
 * /api/v1/categories/{id}:
 *   delete:
 *     summary: Supprimer une catégorie (soft delete) (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Catégorie supprimée
 */
router.delete('/:id', categoryController.deleteCategory);

/**
 * @swagger
 * /api/v1/categories/{id}/restore:
 *   post:
 *     summary: Restaurer une catégorie supprimée (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Catégorie restaurée
 */
router.post('/:id/restore', categoryController.restoreCategory);

/**
 * @swagger
 * /api/v1/categories/{id}/permanently-delete:
 *   delete:
 *     summary: Supprimer définitivement une catégorie (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Catégorie supprimée définitivement
 */
router.delete('/:id/permanently-delete', categoryController.permanentlyDeleteCategory);

/**
 * @swagger
 * /api/v1/categories/{id}/status:
 *   patch:
 *     summary: Activer/désactiver une catégorie (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Statut de la catégorie modifié
 */
router.patch('/:id/status', categoryController.toggleCategoryStatus);

/**
 * @swagger
 * /api/v1/categories/{id}/image:
 *   post:
 *     summary: Uploader une image pour une catégorie (Admin)
 *     tags: [Catégories Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Fichier image
 *     responses:
 *       200:
 *         description: Image uploadée
 */
router.post(
  '/:id/image',
  uploadCategoryImage.single('image'),
  validateImageUpload,
  categoryController.uploadCategoryImage
);

/**
 * @swagger
 * /api/v1/categories/bulk/activate:
 *   post:
 *     summary: Activer plusieurs catégories (Admin)
 *     tags: [Catégories Admin]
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
 *                   type: integer
 *     responses:
 *       200:
 *         description: Catégories activées
 */
router.post('/bulk/activate', categoryController.bulkActivateCategories);

/**
 * @swagger
 * /api/v1/categories/bulk/deactivate:
 *   post:
 *     summary: Désactiver plusieurs catégories (Admin)
 *     tags: [Catégories Admin]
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
 *                   type: integer
 *     responses:
 *       200:
 *         description: Catégories désactivées
 */
router.post('/bulk/deactivate', categoryController.bulkDeactivateCategories);

/**
 * @swagger
 * /api/v1/categories/bulk/delete:
 *   post:
 *     summary: Supprimer plusieurs catégories (Admin)
 *     tags: [Catégories Admin]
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
 *                   type: integer
 *     responses:
 *       200:
 *         description: Catégories supprimées
 */
router.post('/bulk/delete', categoryController.bulkDeleteCategories);

/**
 * @swagger
 * /api/v1/categories/bulk/restore:
 *   post:
 *     summary: Restaurer plusieurs catégories (Admin)
 *     tags: [Catégories Admin]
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
 *                   type: integer
 *     responses:
 *       200:
 *         description: Catégories restaurées
 */
router.post('/bulk/restore', categoryController.bulkRestoreCategories);

export default router;
