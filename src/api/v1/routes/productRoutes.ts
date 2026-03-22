import { Router } from 'express';
import { ProductController } from '../controllers/productController';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import {
  uploadProductImage,
  uploadProductImages,
  validateImageUpload,
} from '../middlewares/uploadMiddleware';

 
const router = Router();
 
const productController = new ProductController();

/**
 * @swagger
 * /api/v1/products/public:
 *   get:
 *     summary: Récupérer les produits publics
 *     tags: [Produits]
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
 *           default: 12
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: min_price
 *         schema:
 *           type: number
 *       - in: query
 *         name: max_price
 *         schema:
 *           type: number
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [price_asc, price_desc, name_asc, name_desc, newest, oldest]
 *     responses:
 *       200:
 *         description: Liste des produits publics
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
 *                       description:
 *                         type: string
 *                       price:
 *                         type: number
 *                       original_price:
 *                         type: number
 *                       discount:
 *                         type: number
 *                       image:
 *                         type: string
 *                       category:
 *                         type: object
 *                       unit:
 *                         type: string
 *                       stock:
 *                         type: integer
 *                       is_active:
 *                         type: boolean
 */
// Routes publiques
router.get('/public', productController.getPublicProducts);
router.get('/public/popular', productController.getPopularProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/one-per-category', productController.getOnePerCategory);
router.get('/top', productController.getTopProducts);

/**
 * @swagger
 * /api/v1/products/public/{id}:
 *   get:
 *     summary: Récupérer un produit public par ID
 *     tags: [Produits]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détails du produit
 *       404:
 *         description: Produit non trouvé
 */
router.get('/public/:id', productController.getPublicProductById);

/**
 * @swagger
 * /api/v1/products:
 *   get:
 *     summary: Récupérer tous les produits (Admin)
 *     tags: [Produits Admin]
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
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: is_active
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Liste des produits
 */
// Routes pour les produits (admin seulement)
router.get('/', authenticate, authorize('admin'), productController.getProducts);

/**
 * @swagger
 * /api/v1/products/stats:
 *   get:
 *     summary: Statistiques des produits (Admin)
 *     tags: [Produits Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques des produits
 */
router.get('/stats', authenticate, authorize('admin'), productController.getProductStats);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   get:
 *     summary: Récupérer un produit par ID (Admin)
 *     tags: [Produits Admin]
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
 *         description: Détails du produit
 *       404:
 *         description: Produit non trouvé
 */
router.get('/:id', authenticate, authorize('admin'), productController.getProductById);

/**
 * @swagger
 * /api/v1/products:
 *   post:
 *     summary: Créer un nouveau produit (Admin)
 *     tags: [Produits Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               original_price:
 *                 type: number
 *               discount:
 *                 type: number
 *               category_id:
 *                 type: integer
 *               unit:
 *                 type: string
 *                 default: "pièce"
 *               stock:
 *                 type: integer
 *                 default: 0
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Images du produit (max 4)
 *     responses:
 *       201:
 *         description: Produit créé
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  uploadProductImages.array('images', 4),
  productController.createProduct
);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   put:
 *     summary: Mettre à jour un produit (Admin)
 *     tags: [Produits Admin]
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
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               original_price:
 *                 type: number
 *               discount:
 *                 type: number
 *               category_id:
 *                 type: integer
 *               unit:
 *                 type: string
 *               stock:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Produit mis à jour
 */
router.put('/:id', authenticate, authorize('admin'), productController.updateProduct);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   delete:
 *     summary: Supprimer un produit (Admin)
 *     tags: [Produits Admin]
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
 *         description: Produit supprimé
 */
router.delete('/:id', authenticate, authorize('admin'), productController.deleteProduct);

/**
 * @swagger
 * /api/v1/products/{id}/status:
 *   patch:
 *     summary: Activer/désactiver un produit (Admin)
 *     tags: [Produits Admin]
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
 *         description: Statut du produit modifié
 */
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  productController.toggleProductStatus
);

/**
 * @swagger
 * /api/v1/products/{id}/images:
 *   post:
 *     summary: Uploader une image pour un produit (Admin)
 *     tags: [Produits Admin]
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
// Routes pour les images
router.post(
  '/:id/images',
  authenticate,
  authorize('admin'),
  uploadProductImage.single('image'),
  validateImageUpload,
  productController.uploadProductImage
);

/**
 * @swagger
 * /api/v1/products/{id}/images/{imageId}:
 *   delete:
 *     summary: Supprimer une image de produit (Admin)
 *     tags: [Produits Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: imageId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Image supprimée
 */
router.delete(
  '/:id/images/:imageId',
  authenticate,
  authorize('admin'),
  productController.removeProductImage
);

/**
 * @swagger
 * /api/v1/products/{id}/images/{imageId}/main:
 *   patch:
 *     summary: Définir une image comme principale (Admin)
 *     tags: [Produits Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: imageId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Image définie comme principale
 */
router.patch(
  '/:id/images/:imageId/main',
  authenticate,
  authorize('admin'),
  productController.setMainImage
);

/**
 * @swagger
 * /api/v1/products/bulk/activate:
 *   post:
 *     summary: Activer plusieurs produits (Admin)
 *     tags: [Produits Admin]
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
 *         description: Produits activés
 */
// Routes d'opérations en lot
router.post(
  '/bulk/activate',
  authenticate,
  authorize('admin'),
  productController.bulkActivateProducts
);

/**
 * @swagger
 * /api/v1/products/bulk/deactivate:
 *   post:
 *     summary: Désactiver plusieurs produits (Admin)
 *     tags: [Produits Admin]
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
 *         description: Produits désactivés
 */
router.post(
  '/bulk/deactivate',
  authenticate,
  authorize('admin'),
  productController.bulkDeactivateProducts
);

/**
 * @swagger
 * /api/v1/products/bulk/delete:
 *   post:
 *     summary: Supprimer plusieurs produits (Admin)
 *     tags: [Produits Admin]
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
 *         description: Produits supprimés
 */
router.post('/bulk/delete', authenticate, authorize('admin'), productController.bulkDeleteProducts);

/**
 * @swagger
 * /api/v1/products/bulk/change-category:
 *   post:
 *     summary: Changer la catégorie de plusieurs produits (Admin)
 *     tags: [Produits Admin]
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
 *               - category_id
 *             properties:
 *               ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *               category_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Catégorie des produits changée
 */
router.post(
  '/bulk/change-category',
  authenticate,
  authorize('admin'),
  productController.bulkChangeCategory
);

/**
 * @swagger
 * /api/v1/products/bulk/update-stock:
 *   post:
 *     summary: Mettre à jour le stock de plusieurs produits (Admin)
 *     tags: [Produits Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - updates
 *             properties:
 *               updates:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - id
 *                     - stock
 *                   properties:
 *                     id:
 *                       type: integer
 *                     stock:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Stock des produits mis à jour
 */
router.post(
  '/bulk/update-stock',
  authenticate,
  authorize('admin'),
  productController.bulkUpdateStock
);

export default router;
