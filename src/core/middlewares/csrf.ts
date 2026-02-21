// =============================================================================
// SÉCURITÉ - MIDDLEWARE CSRF PROTECTION
// =============================================================================
// Protection contre les attaques CSRF (Cross-Site Request Forgery)
// Utilise le pattern Double Submit Cookie

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

/**
 * Génère un token CSRF aléatoire
 */
export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Calcule la signature du token pour vérification
 */
function computeTokenSignature(token: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}

// =============================================================================
// CONFIGURATION
// =============================================================================

// Secret pour signer les tokens CSRF (doit être stocké en sécurité)
let CSRF_SECRET = process.env.CSRF_SECRET;
if (!CSRF_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('CSRF_SECRET manquant en production');
  }
  console.warn('⚠️ CSRF_SECRET manquant en développement, secret temporaire généré');
  CSRF_SECRET = crypto.randomBytes(32).toString('hex');
}

// Nom des cookies
export const CSRF_COOKIE_NAME = 'csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

// Durée de vie du cookie CSRF (1 heure)
const CSRF_COOKIE_MAX_AGE = 60 * 60 * 1000;

// =============================================================================
// TYPES
// =============================================================================

declare global {
  namespace Express {
    interface Request {
      csrfToken?: string;
    }
  }
}

// =============================================================================
// FONCTIONS EXPORTÉES
// =============================================================================

/**
 * Middleware pour générer et définir le token CSRF
 */
export const csrfMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Vérifier si un token existe déjà (pour les requêtes GET)
    let token = req.cookies?.[CSRF_COOKIE_NAME];

    // Vérifier aussi le header pour les requêtes avec token existant
    if (!token) {
      token = req.headers[CSRF_HEADER_NAME] as string;
    }

    // Si pas de token, en générer un nouveau
    if (!token) {
      token = generateCSRFToken();
    }

    // Stocker le token dans la requête pour usage ultérieur
    req.csrfToken = token;

    // Définir le cookie CSRF (si pas déjà présent ou pour renouvellement)
    const csrfTokenFromCookie = req.cookies?.[CSRF_COOKIE_NAME];

    if (!csrfTokenFromCookie) {
      res.cookie(CSRF_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: CSRF_COOKIE_MAX_AGE,
        path: '/',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware pour vérifier le token CSRF
 * À utiliser sur les routes POST, PUT, DELETE, PATCH
 */
export const verifyCSRF = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Ignorer les méthodes sûres (GET, HEAD, OPTIONS)
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }

    // Récupérer le token du cookie
    const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];

    // Récupérer le token du header
    const headerToken = req.headers[CSRF_HEADER_NAME] as string;

    // Les deux tokens doivent être présents
    if (!cookieToken || !headerToken) {
      res.status(403).json({
        success: false,
        message: 'Token CSRF manquant',
        code: 'CSRF_MISSING_TOKEN',
      });
      return;
    }

    // Vérifier que les tokens correspondent
    if (cookieToken !== headerToken) {
      console.warn(`⚠️ Tentative CSRF détectée depuis IP: ${req.ip}`);
      res.status(403).json({
        success: false,
        message: 'Token CSRF invalide',
        code: 'CSRF_INVALID_TOKEN',
      });
      return;
    }

    // Token valide
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware combiné: génère le token ET vérifie pour les méthodes non-sûres
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
  // Générer/récupérer le token
  csrfMiddleware(req, res, (err) => {
    if (err) {
      next(err);
      return;
    }

    // Vérifier pour les méthodes non-sûres
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      verifyCSRF(req, res, next);
    } else {
      next();
    }
  });
};

/**
 * Fonction utilitaire pour vérifier un token CSRF manuellement
 */
export function verifyCSRFToken(tokenFromCookie: string, tokenFromHeader: string): boolean {
  return tokenFromCookie === tokenFromHeader;
}

/**
 * Renouvelle le token CSRF (pour les actions sensibles)
 */
export function renewCSRFToken(req: Request, res: Response): string {
  const newToken = generateCSRFToken();

  // Mettre à jour le cookie
  res.cookie(CSRF_COOKIE_NAME, newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: CSRF_COOKIE_MAX_AGE,
    path: '/',
  });

  return newToken;
}

// =============================================================================
// EXPORT PAR DÉFAUT
// =============================================================================

export default {
  middleware: csrfMiddleware,
  verify: verifyCSRF,
  combined: csrfProtection,
  generateToken: generateCSRFToken,
  renewToken: renewCSRFToken,
  verifyToken: verifyCSRFToken,
  COOKIE_NAME: CSRF_COOKIE_NAME,
  HEADER_NAME: CSRF_HEADER_NAME,
};
