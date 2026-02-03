import { Router } from 'express';
import { SearchController } from '../controllers/searchController';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const searchController = new SearchController();

/**
 * @swagger
 * /api/v1/search/products:
 *   get:
 *     summary: Recherche avancée de produits
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *         description: Terme de recherche
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: ID de la catégorie
 *       - in: query
 *         name: min_price
 *         schema:
 *           type: number
 *         description: Prix minimum
 *       - in: query
 *         name: max_price
 *         schema:
 *           type: number
 *         description: Prix maximum
 *       - in: query
 *         name: in_stock
 *         schema:
 *           type: boolean
 *         description: Produits en stock uniquement
 *       - in: query
 *         name: sort_by
 *         schema:
 *           type: string
 *           enum: [relevance, price_asc, price_desc, newest, rating]
 *         description: Tri des résultats
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Nombre de résultats par page
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Offset pour la pagination
 *     responses:
 *       200:
 *         description: Résultats de recherche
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
 *                     $ref: '#/components/schemas/Product'
 *                 total:
 *                   type: integer
 *                   description: Nombre total de résultats
 *                 facets:
 *                   type: object
 *                   properties:
 *                     categories:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           name:
 *                             type: string
 *                           count:
 *                             type: integer
 *                     price_ranges:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           min:
 *                             type: number
 *                           max:
 *                             type: number
 *                           count:
 *                             type: integer
 *                 suggestions:
 *                   type: array
 *                   items:
 *                     type: string
 *                 _links:
 *                   $ref: '#/components/schemas/Links'
 */
router.get('/products', searchController.searchProducts);

/**
 * @swagger
 * /api/v1/search/autocomplete:
 *   get:
 *     summary: Autocomplétion de recherche
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Terme de recherche partiel
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Nombre maximum de suggestions
 *     responses:
 *       200:
 *         description: Suggestions d'autocomplétion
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
 *                     type: string
 *                 _links:
 *                   type: object
 */
router.get('/autocomplete', searchController.autocomplete);

/**
 * @swagger
 * /api/v1/products/{id}/similar:
 *   get:
 *     summary: Produits similaires
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du produit
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 6
 *         description: Nombre de produits similaires
 *     responses:
 *       200:
 *         description: Produits similaires trouvés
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
 *                     $ref: '#/components/schemas/Product'
 *                 _links:
 *                   type: object
 */
router.get('/products/:id/similar', searchController.getSimilarProducts);

/**
 * @swagger
 * /api/v1/search/popular:
 *   get:
 *     summary: Termes de recherche populaires
 *     tags: [Search]
 *     responses:
 *       200:
 *         description: Termes de recherche populaires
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
 *                     type: string
 */
router.get('/popular', searchController.getPopularSearches);

export default router;
