import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/authController';
import { authenticate } from '../../../core/middlewares/auth';
import { validateRequest } from '../../../core/middlewares/validation';
import { registerSchema, loginSchema, refreshTokenSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } from '../validators/authValidators';

 
const router = Router();
 
const authController = new AuthController();

// Rate limiter spécifique pour les tentatives de connexion (brute-force protection)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 échecs max par IP (protection brute-force)
  // Seuls les échecs comptent : beaucoup de clients mobiles partagent la même IP (CGNAT
  // des opérateurs), et des connexions réussies ne doivent pas bloquer les autres.
  skipSuccessfulRequests: true,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter pour la réinitialisation de mot de passe
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5, // 5 demandes par heure par IP + téléphone
  keyGenerator: (req) => {
    // Safely extract phone from body or query with null checks
    const phone = (req.body && typeof req.body === 'object' && req.body.phone) 
      || (req.query && typeof req.query === 'object' && req.query.phone) 
      || '';
    // Normalize phone - extract only digits
    const normalizedPhone = String(phone).replace(/\D/g, '');
    // Use req.ip or manually extracted IP for IPv4/IPv6
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    // Use minimum 8 digits for valid phone (most phone numbers are 8-15 digits)
    // This prevents rate limiter bypass with invalid numbers
    if (normalizedPhone.length < 8) {
      return `ip-only:${ip}`;
    }
    return `${ip}-${normalizedPhone}`;
  },
  validate: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Trop de demandes de réinitialisation. Réessayez dans 1 heure.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter pour la vérification du code de réinitialisation
const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 tentatives max par IP + téléphone
  keyGenerator: (req) => {
    // Safely extract phone from body or query with null checks
    const phone = (req.body && typeof req.body === 'object' && req.body.phone) 
      || (req.query && typeof req.query === 'object' && req.query.phone) 
      || '';
    // Normalize phone - extract only digits
    const normalizedPhone = String(phone).replace(/\D/g, '');
    // Use req.ip or manually extracted IP for IPv4/IPv6
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    // Use minimum 8 digits for valid phone (most phone numbers are 8-15 digits)
    // This prevents rate limiter bypass with invalid numbers
    if (normalizedPhone.length < 8) {
      return `ip-only:${ip}`;
    }
    return `${ip}-${normalizedPhone}`;
  },
  validate: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Trop de tentatives. Réessayez dans 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - password
 *               - full_name
 *             properties:
 *               phone:
 *                 type: string
 *                 description: Numéro de téléphone (format international)
 *                 example: "+221771234567"
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 description: Mot de passe
 *                 example: "password123"
 *               full_name:
 *                 type: string
 *                 description: Nom complet
 *                 example: "Jean Dupont"
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email optionnel
 *                 example: "jean@example.com"
 *     responses:
 *       201:
 *         description: Inscription réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 code:
 *                   type: string
 *                   example: "AUTH_REGISTER_SUCCESS"
 *                 message:
 *                   type: string
 *                   example: "Inscription réussie"
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         phone:
 *                           type: string
 *                         full_name:
 *                           type: string
 *                         role:
 *                           type: string
 *                           enum: [client, admin]
 *                     tokens:
 *                       type: object
 *                       properties:
 *                         accessToken:
 *                           type: string
 *       400:
 *         description: Données invalides
 *       409:
 *         description: Utilisateur déjà existant
 */
router.post('/register', validateRequest(registerSchema), authController.register);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Connexion utilisateur
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - password
 *             properties:
 *               phone:
 *                 type: string
 *                 description: Numéro de téléphone
 *                 example: "+221771234567"
 *               password:
 *                 type: string
 *                 description: Mot de passe
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 code:
 *                   type: string
 *                   example: "AUTH_LOGIN_SUCCESS"
 *                 message:
 *                   type: string
 *                   example: "Connexion réussie"
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         phone:
 *                           type: string
 *                         full_name:
 *                           type: string
 *                         role:
 *                           type: string
 *                           enum: [client, admin]
 *                     tokens:
 *                       type: object
 *                       properties:
 *                         accessToken:
 *                           type: string
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Identifiants incorrects
 *       429:
 *         description: Trop de tentatives (rate limit)
 */
router.post('/login', loginLimiter, validateRequest(loginSchema), authController.login);

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Rafraîchir le token d'accès
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Token de rafraîchissement
 *     responses:
 *       200:
 *         description: Token rafraîchi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 code:
 *                   type: string
 *                   example: "AUTH_TOKEN_REFRESHED"
 *                 message:
 *                   type: string
 *                   example: "Token rafraîchi"
 *                 data:
 *                   type: object
 *                   properties:
 *                     tokens:
 *                       type: object
 *                       properties:
 *                         accessToken:
 *                           type: string
 *       400:
 *         description: Token invalide
 *       401:
 *         description: Token expiré
 */
router.post('/refresh', validateRequest(refreshTokenSchema), authController.refreshToken);

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Déconnexion utilisateur
 *     tags: [Authentification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 code:
 *                   type: string
 *                   example: "AUTH_LOGOUT_SUCCESS"
 *                 message:
 *                   type: string
 *                   example: "Déconnexion réussie"
 *       401:
 *         description: Token manquant ou invalide
 */
router.post('/logout', authenticate, authController.logout);

// Changement de mot de passe d'un utilisateur connecté (mot de passe actuel exigé)
const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // 10 échecs par compte : freine la recherche du mot de passe actuel
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `change-password:${req.user?.id ?? req.ip}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMIT_EXCEEDED', message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});
router.post('/change-password', authenticate, changePasswordLimiter, validateRequest(changePasswordSchema), authController.changePassword);

/**
 * @swagger
 * /api/v1/auth/forgot-password:
 *   post:
 *     summary: Demander un code de réinitialisation de mot de passe
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 description: Numéro de téléphone
 *                 example: "+221771234567"
 *     responses:
 *       200:
 *         description: Code envoyé (si utilisateur existe)
 *       400:
 *         description: Données invalides
 */
router.post('/forgot-password', forgotPasswordLimiter, validateRequest(forgotPasswordSchema), authController.forgotPassword);

/**
 * @swagger
 * /api/v1/auth/reset-password:
 *   post:
 *     summary: Réinitialiser le mot de passe avec le code de vérification
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - verificationCode
 *               - newPassword
 *             properties:
 *               phone:
 *                 type: string
 *                 description: Numéro de téléphone
 *                 example: "+221771234567"
 *               verificationCode:
 *                 type: string
 *                 description: Code de vérification à 6 chiffres
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 description: Nouveau mot de passe
 *                 example: "NewPassword123!"
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé
 *       400:
 *         description: Code invalide ou expiré
 */
router.post('/reset-password', resetPasswordLimiter, validateRequest(resetPasswordSchema), authController.resetPassword);

export default router;
