import { Router } from 'express';
import { prisma } from '../../../core/prisma/client';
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
router.get('/public/reviews', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit || 6);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 20)
      : 6;

    const reviews = await prisma.productReview.findMany({
      take: limit,
      orderBy: [
        { is_verified: 'desc' },
        { created_at: 'desc' },
      ],
      where: {
        comment: {
          not: null,
        },
        product: {
          is_active: true,
          deleted_at: null,
        },
        user: {
          deleted_at: null,
          is_active: true,
        },
      },
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        is_verified: true,
        created_at: true,
        user: {
          select: {
            full_name: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            image: true,
            category: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    res.json({
      success: true,
      data: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        is_verified: review.is_verified,
        created_at: review.created_at,
        customer_name: review.user.full_name || 'Client IKIGAÏ',
        product: {
          id: review.product.id,
          name: review.product.name,
          image: review.product.image,
          category: review.product.category?.name || null,
        },
      })),
    });
  } catch (error) {
    next(error);
  }
});
router.get('/public/:id/reviews', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID produit invalide',
      });
    }

    const reviews = await prisma.productReview.findMany({
      where: {
        product_id: productId,
        comment: {
          not: null,
        },
        product: {
          is_active: true,
          deleted_at: null,
        },
        user: {
          deleted_at: null,
          is_active: true,
        },
      },
      orderBy: [
        { is_verified: 'desc' },
        { created_at: 'desc' },
      ],
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        is_verified: true,
        created_at: true,
        user: {
          select: {
            full_name: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        is_verified: review.is_verified,
        created_at: review.created_at,
        customer_name: review.user.full_name || 'Client IKIGAÏ',
      })),
    });
  } catch (error) {
    next(error);
  }
});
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
router.post('/:id/reviews', authenticate, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID produit invalide',
      });
    }

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentification requise',
      });
    }

    const rating = Number(req.body?.rating);
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'La note doit être comprise entre 1 et 5',
      });
    }

    if (comment.length < 10) {
      return res.status(400).json({
        success: false,
        message: "L'avis doit contenir au moins 10 caractères",
      });
    }

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        is_active: true,
        deleted_at: null,
      },
      select: { id: true },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Produit introuvable',
      });
    }

    const hasDeliveredOrder = await prisma.orderItem.findFirst({
      where: {
        product_id: productId,
        order: {
          user_id: req.user.id,
          status: 'delivered',
        },
      },
      select: { id: true },
    });

    const existingReview = await prisma.productReview.findFirst({
      where: {
        product_id: productId,
        user_id: req.user.id,
      },
      select: { id: true },
    });

    const review = existingReview
      ? await prisma.productReview.update({
          where: { id: existingReview.id },
          data: {
            rating,
            title: title || null,
            comment,
            is_verified: Boolean(hasDeliveredOrder),
          },
          select: {
            id: true,
            rating: true,
            title: true,
            comment: true,
            is_verified: true,
            created_at: true,
            updated_at: true,
          },
        })
      : await prisma.productReview.create({
          data: {
            user_id: req.user.id,
            product_id: productId,
            rating,
            title: title || null,
            comment,
            is_verified: Boolean(hasDeliveredOrder),
          },
          select: {
            id: true,
            rating: true,
            title: true,
            comment: true,
            is_verified: true,
            created_at: true,
            updated_at: true,
          },
        });

    res.status(existingReview ? 200 : 201).json({
      success: true,
      message: existingReview ? 'Avis mis à jour avec succès' : 'Avis publié avec succès',
      data: review,
    });
  } catch (error) {
    next(error);
  }
});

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
