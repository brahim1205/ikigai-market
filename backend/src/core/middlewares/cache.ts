import { Request, Response, NextFunction } from 'express';

/**
 * Cache-Control pour les lectures publiques.
 *
 * - Seules les requêtes GET/HEAD anonymes sont cachables (`public`).
 * - Toute requête authentifiée (header Authorization ou cookie de session) est
 *   marquée `private, no-store` : les réponses admin ne doivent jamais être
 *   conservées par un proxy/CDN ni servies périmées.
 * - L'ETag est laissé à Express, qui le calcule sur le contenu de la réponse et
 *   répond 304 uniquement si les données n'ont pas changé.
 */
export const cacheMiddleware = (maxAge: number = 60) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    const isAuthenticated = Boolean(req.headers.authorization || req.cookies?.accessToken);

    if (!isRead || isAuthenticated) {
      res.set('Cache-Control', 'private, no-store');
      return next();
    }

    res.set('Cache-Control', `public, max-age=${maxAge}, stale-while-revalidate=${maxAge * 5}`);
    res.vary('Accept-Language');
    next();
  };
};

/**
 * Middleware pour les ressources statiques (images, CSS, JS)
 */
export const staticCacheMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Cache agressif pour les assets statiques (1 heure)
  res.set('Cache-Control', 'public, max-age=3600, immutable');
  res.set('Expires', new Date(Date.now() + 3600000).toUTCString());

  next();
};

/**
 * Middleware pour désactiver le cache (pour données sensibles)
 */
export const noCacheMiddleware = (req: Request, res: Response, next: NextFunction) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');

  next();
};
