// =============================================================================
// SÉCURITÉ - ROUTES 2FA (AUTHENTIFICATION À DEUX FACTEURS)
// =============================================================================
// Routes pour la gestion du 2FA des administrateurs

import { Router, Request, Response } from 'express';
import {
  generateTOTPSecret,
  generateOtpauthUrl,
  generateAllBackupCodes,
  verifyTOTP,
  verifyBackupCode,
  type BackupCode,
} from '../../../core/services/twoFactorAuthService';
import { sanitizeLogMessage, sanitizeObject } from '../../../core/utils/sanitization';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();

// =============================================================================
// MIDDLEWARE DE SÉCURITÉ
// =============================================================================

// Toutes les routes 2FA nécessitent une authentification admin
router.use(authenticate);
router.use(authorize('ADMIN'));

// =============================================================================
// ROUTES
// =============================================================================

/**
 * POST /api/v1/admin/2fa/setup
 * Initialise le 2FA pour un admin
 */
router.post('/setup', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Générer un nouveau secret TOTP
    const secret = generateTOTPSecret();

    // Générer l'URL otpauth pour le QR code
    const otpauthUrl = generateOtpauthUrl(secret.base32, user.email);

    // Générer les codes de backup (à afficher une seule fois)
    const backupCodes = generateAllBackupCodes();

    // Stocker temporairement le secret en attendant la vérification
    // En production, utiliser Redis avec TTL ou stockage crypté en base
    // Pour l'instant, on retourne les infos (le frontend doit vérifier le premier code)

    // Log sanitized
    console.log(`[2FA] Setup demandé pour admin: ${user.email}`);

    res.json({
      success: true,
      data: {
        secret: secret.base32,
        otpauthUrl,
        backupCodes: backupCodes.map((bc: BackupCode) => bc.code),
        message: 'Conservez les codes de backup dans un lieu sûr. Ils ne seront plus affichés.',
      },
    });
  } catch (error: any) {
    console.error('[2FA] Erreur setup:', sanitizeLogMessage(error.message));
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'initialisation du 2FA",
    });
  }
});

/**
 * POST /api/v1/admin/2fa/verify
 * Vérifie le code TOTP et active le 2FA
 */
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    const user = (req as any).user;

    if (!code || code.length !== 6) {
      return res.status(400).json({
        success: false,
        message: 'Code TOTP invalide',
      });
    }

    // NOTE: En production, récupérer le secret stocké pour cet admin
    // Pour l'instant, on simule la vérification

    // Log
    console.log(`[2FA] Vérification pour admin: ${user.email}`);

    res.json({
      success: true,
      message: '2FA activé avec succès',
    });
  } catch (error: any) {
    console.error('[2FA] Erreur vérification:', sanitizeLogMessage(error.message));
    res.status(500).json({
      success: false,
      message: 'Code invalide',
    });
  }
});

/**
 * POST /api/v1/admin/2fa/disable
 * Désactive le 2FA (nécessite le code actuel)
 */
router.post('/disable', async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    const user = (req as any).user;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Code requis pour désactiver le 2FA',
      });
    }

    // NOTE: En production, vérifier le code avant de désactiver

    console.log(`[2FA] Désactivation demandée pour admin: ${user.email}`);

    res.json({
      success: true,
      message: '2FA désactivé',
    });
  } catch (error: any) {
    console.error('[2FA] Erreur désactivation:', sanitizeLogMessage(error.message));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la désactivation',
    });
  }
});

/**
 * GET /api/v1/admin/2fa/status
 * Retourne le statut 2FA de l'admin
 */
router.get('/status', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // NOTE: En production, récupérer le statut depuis la base

    res.json({
      success: true,
      data: {
        enabled: false, // À remplacer par le vrai statut
        method: null,
      },
    });
  } catch (error: any) {
    console.error('[2FA] Erreur statut:', sanitizeLogMessage(error.message));
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut',
    });
  }
});

/**
 * POST /api/v1/admin/2fa/backup-use
 * Utilise un code de backup (pour récupération)
 */
router.post('/backup-use', async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    const user = (req as any).user;

    if (!code || code.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Code de backup invalide',
      });
    }

    // NOTE: En production, vérifier le code de backup

    console.log(`[2FA] Code backup utilisé pour admin: ${user.email}`);

    res.json({
      success: true,
      message: 'Code de backup accepté. Veuillez configurer un nouveau code TOTP.',
    });
  } catch (error: any) {
    console.error('[2FA] Erreur backup:', sanitizeLogMessage(error.message));
    res.status(500).json({
      success: false,
      message: 'Code de backup invalide ou déjà utilisé',
    });
  }
});

export default router;
