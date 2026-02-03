import { Request, Response } from 'express';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import searchService from '../../../core/services/searchService';
import { successResponse, generatePaginationLinks } from '../../../core/utils/responseFormatter';

export class SearchController {
  /**
   * GET /api/v1/search/products
   * Recherche avancée de produits
   */
  searchProducts = async (req: Request, res: Response) => {
    try {
      const {
        q: query,
        category_id,
        min_price,
        max_price,
        in_stock,
        sort_by,
        limit = 20,
        offset = 0,
      } = req.query;

      if (!query || typeof query !== 'string' || query.trim().length < 2) {
        throw new AppError(
          'Le terme de recherche doit contenir au moins 2 caractères',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        query: query.trim(),
        category_id: category_id ? parseInt(category_id as string) : undefined,
        min_price: min_price ? parseFloat(min_price as string) : undefined,
        max_price: max_price ? parseFloat(max_price as string) : undefined,
        in_stock: in_stock === 'true',
        sort_by: sort_by as any,
        limit: Math.min(parseInt(limit as string) || 20, 100),
        offset: parseInt(offset as string) || 0,
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await searchService.searchProducts(filters);

      // Ajouter les liens de pagination
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const paginationLinks = generatePaginationLinks(
        Math.floor(filters.offset / filters.limit) + 1,
        filters.limit,
        Math.ceil(result.total / filters.limit)
      );

      res.json({
        ...successResponse(result.products, paginationLinks),
        total: result.total,
        facets: result.facets,
        suggestions: result.suggestions,
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * GET /api/v1/search/autocomplete
   * Autocomplétion pour la recherche
   */
  autocomplete = async (req: Request, res: Response) => {
    try {
      const { q: query, limit = 10 } = req.query;

      if (!query || typeof query !== 'string') {
        return res.json(successResponse([], { search: '/api/v1/search/products' }));
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const suggestions = await searchService.autocomplete(
        query.trim(),
        Math.min(parseInt(limit as string) || 10, 20)
      );

      res.json(successResponse(suggestions, { search: '/api/v1/search/products' }));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * GET /api/v1/products/:id/similar
   * Produits similaires
   */
  getSimilarProducts = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new AppError('ID de produit invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const limit = Math.min(parseInt(req.query.limit as string) || 6, 20);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const similarProducts = await searchService.findSimilarProducts(id, limit);

      res.json(
        successResponse(similarProducts, {
          product: `/api/v1/products/${id}`,
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  /**
   * GET /api/v1/search/popular
   * Termes de recherche populaires
   */
  getPopularSearches = async (req: Request, res: Response) => {
    try {
      // Dans une vraie implémentation, on récupérerait les termes populaires
      // Pour l'instant, retourner une liste statique
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const popularSearches = [
        'smartphone',
        'ordinateur',
        'chaussures',
        'vêtements',
        'maison',
        'jardin',
      ];

      res.json(successResponse(popularSearches));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError = (error: any, res: Response) => {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
        correlationId: res.locals.correlationId,
      });
    } else {
      res.status(500).json({
        success: false,
        code: ResponseCodes.INTERNAL_SERVER_ERROR,
        message: 'Erreur interne du serveur',
        correlationId: res.locals.correlationId,
      });
    }
  };
}
