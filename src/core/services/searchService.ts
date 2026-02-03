import { prisma } from '../prisma/client';
import logger from '../utils/logger';
import { searchQueriesTotal } from './metricsService';

export interface SearchFilters {
  query: string;
  category_id?: number;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  sort_by?: 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'rating';
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  products: any[];
  total: number;
  facets: {
    categories: Array<{ id: number; name: string; count: number }>;
    price_ranges: Array<{ min: number; max: number; count: number }>;
  };
  suggestions: string[];
}

class SearchService {
  /**
   * Recherche full-text avancée avec PostgreSQL
   */
  async searchProducts(filters: SearchFilters): Promise<SearchResult> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const startTime = Date.now();

    try {
      const {
        query,
        category_id,
        min_price,
        max_price,
        in_stock,
        sort_by = 'relevance',
        limit = 20,
        offset = 0,
      } = filters;

      // Construction de la requête de recherche
      let whereClause: any = {
        is_active: true,
      };

      // Filtre par catégorie
      if (category_id) {
        whereClause.category_id = category_id;
      }

      // Filtre par prix
      if (min_price !== undefined || max_price !== undefined) {
        whereClause.price = {};
        if (min_price !== undefined) whereClause.price.gte = min_price;
        if (max_price !== undefined) whereClause.price.lte = max_price;
      }

      // Filtre stock
      if (in_stock) {
        whereClause.stock = { gt: 0 };
      }

      // Recherche textuelle avec PostgreSQL full-text search
      if (query && query.trim()) {
        // Créer un vector de recherche à partir de la requête
        this.buildSearchVector(query);

        whereClause.OR = [
          // Recherche exacte sur le nom
          { name: { contains: query, mode: 'insensitive' } },
          // Recherche dans la description
          { description: { contains: query, mode: 'insensitive' } },
          // Recherche full-text avec similarité
          {
            name: {
              search: this.buildTsQuery(query),
            },
          },
          {
            description: {
              search: this.buildTsQuery(query),
            },
          },
        ];
      }

      // Tri
      let orderBy: any = { created_at: 'desc' };
      switch (sort_by) {
        case 'price_asc':
          orderBy = { price: 'asc' };
          break;
        case 'price_desc':
          orderBy = { price: 'desc' };
          break;
        case 'newest':
          orderBy = { created_at: 'desc' };
          break;
        case 'rating':
          // Note: Nécessiterait un système d'avis
          orderBy = { created_at: 'desc' };
          break;
        case 'relevance':
        default:
          if (query) {
            // Pour la pertinence, on trie par similarité avec la requête
            orderBy = { name: 'asc' }; // Simplifié
          }
          break;
      }

      // Exécuter la recherche
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where: whereClause,
          include: {
            category: {
              select: { id: true, name: true, slug: true },
            },
            _count: {
              select: { order_items: true },
            },
          },
          orderBy,
          take: limit,
          skip: offset,
        }),
        prisma.product.count({ where: whereClause }),
      ]);

      // Calculer les facettes
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const facets = await this.calculateFacets(query, category_id);

      // Générer des suggestions
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const suggestions = await this.generateSuggestions(query);

      // Métriques
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const duration = (Date.now() - startTime) / 1000;
      searchQueriesTotal.inc({
        query: query?.substring(0, 50) || '',
        has_results: products.length > 0 ? 'true' : 'false',
      });

      logger.info(`Search completed in ${duration}s`, {
        query,
        total_results: total,
        returned_results: products.length,
        duration,
      });

      return {
        products,
        total,
        facets,
        suggestions,
      };
    } catch (error) {
      logger.error('Search error:', error);
      searchQueriesTotal.inc({
        query: filters.query?.substring(0, 50) || '',
        has_results: 'false',
      });

      // Retourner un résultat vide en cas d'erreur
      return {
        products: [],
        total: 0,
        facets: { categories: [], price_ranges: [] },
        suggestions: [],
      };
    }
  }

  /**
   * Recherche par autocomplétion
   */
  async autocomplete(query: string, limit: number = 10): Promise<string[]> {
    if (!query || query.length < 2) return [];

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const products = await prisma.product.findMany({
        where: {
          is_active: true,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
        select: { name: true },
        take: limit,
        orderBy: { name: 'asc' },
      });

      return [...new Set(products.map((p) => p.name))];
    } catch (error) {
      logger.error('Autocomplete error:', error);
      return [];
    }
  }

  /**
   * Recherche de produits populaires/similaires
   */
  async findSimilarProducts(productId: number, limit: number = 6): Promise<any[]> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: { category: true },
      });

      if (!product) return [];

      // Trouver des produits similaires dans la même catégorie
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const similarProducts = await prisma.product.findMany({
        where: {
          id: { not: productId },
          category_id: product.category_id,
          is_active: true,
          stock: { gt: 0 },
        },
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
        orderBy: { created_at: 'desc' },
        take: limit,
      });

      return similarProducts;
    } catch (error) {
      logger.error('Find similar products error:', error);
      return [];
    }
  }

  /**
   * Construire un vector de recherche PostgreSQL
   */
  private buildSearchVector(query: string): string {
    // Nettoyer et préparer la requête pour PostgreSQL full-text search
    return query
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2)
      .join(' & ');
  }

  /**
   * Construire une requête tsquery PostgreSQL
   */
  private buildTsQuery(query: string): string {
    // Simplifié pour l'exemple - en production, utiliser to_tsquery
    return query.toLowerCase().replace(/[^\w\s]/g, ' ');
  }

  /**
   * Calculer les facettes pour les filtres
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private async calculateFacets(query?: string, _categoryId?: number) {
    try {
      // Facettes de catégories
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const categoryFacets = await prisma.product.groupBy({
        by: ['category_id'],
        where: {
          is_active: true,
          ...(query && {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } },
            ],
          }),
        },
        _count: { category_id: true },
        orderBy: { _count: { category_id: 'desc' } },
        take: 10,
      });

      // Récupérer les noms des catégories
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const categoryIds = categoryFacets
        .map((cf) => cf.category_id)
        .filter((id): id is number => id !== null);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const categories = await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true },
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const categoriesFacet = categoryFacets
        .filter((cf) => cf.category_id)
        .map((cf) => ({
          id: cf.category_id!,
          name: categoryMap.get(cf.category_id!) || 'Unknown',
          count: cf._count.category_id,
        }));

      // Facettes de prix (plages prédéfinies)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const priceRanges = [
        { min: 0, max: 1000 },
        { min: 1000, max: 5000 },
        { min: 5000, max: 10000 },
        { min: 10000, max: 25000 },
        { min: 25000, max: 50000 },
      ];

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const priceFacets = await Promise.all(
        priceRanges.map(async (range) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const count = await prisma.product.count({
            where: {
              is_active: true,
              price: { gte: range.min, lte: range.max },
              ...(query && {
                OR: [
                  { name: { contains: query, mode: 'insensitive' } },
                  { description: { contains: query, mode: 'insensitive' } },
                ],
              }),
            },
          });
          return { ...range, count };
        })
      );

      return {
        categories: categoriesFacet,
        price_ranges: priceFacets.filter((pf) => pf.count > 0),
      };
    } catch (error) {
      logger.error('Calculate facets error:', error);
      return { categories: [], price_ranges: [] };
    }
  }

  /**
   * Générer des suggestions de recherche
   */
  private async generateSuggestions(query: string): Promise<string[]> {
    if (!query || query.length < 3) return [];

    try {
      // Trouver des termes similaires dans les noms de produits
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const suggestions = await prisma.product.findMany({
        where: {
          is_active: true,
          name: { contains: query, mode: 'insensitive' },
        },
        select: { name: true },
        take: 5,
        orderBy: { name: 'asc' },
      });

      return [...new Set(suggestions.map((s) => s.name))];
    } catch (error) {
      logger.error('Generate suggestions error:', error);
      return [];
    }
  }

  /**
   * Indexer un produit pour la recherche (à appeler lors de la création/mise à jour)
   */
  async indexProduct(productId: number): Promise<void> {
    // Dans une vraie implémentation, on pourrait mettre à jour un index séparé
    // Pour l'instant, on se contente de logger
    logger.debug(`Product ${productId} indexed for search`);
  }

  /**
   * Supprimer un produit de l'index
   */
  async removeFromIndex(productId: number): Promise<void> {
    logger.debug(`Product ${productId} removed from search index`);
  }
}

// Export singleton
export const searchService = new SearchService();
export default searchService;
