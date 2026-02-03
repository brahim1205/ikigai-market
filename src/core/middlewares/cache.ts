import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

/**
 * Middleware pour ajouter ETags et Cache-Control aux réponses
 */
export const cacheMiddleware = (maxAge: number = 300) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Générer ETag basé sur l'URL et les paramètres de requête
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const etagContent = `${req.method}-${req.originalUrl}-${JSON.stringify(req.query)}`;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const etag = crypto.createHash('md5').update(etagContent).digest('hex');

    res.set('ETag', `"${etag}"`);

    // Vérifier If-None-Match pour les requêtes conditionnelles
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const ifNoneMatch = req.headers['if-none-match'];
    if (ifNoneMatch && ifNoneMatch.replace(/"/g, '') === etag) {
      res.status(304).end();
      return;
    }

    // Ajouter Cache-Control
    res.set('Cache-Control', `public, max-age=${maxAge}`);

    // Intercepter la réponse pour ajouter Last-Modified
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const originalSend = res.send;
    res.send = function (body: any) {
      res.set('Last-Modified', new Date().toUTCString());
      return originalSend.call(this, body);
    };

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
