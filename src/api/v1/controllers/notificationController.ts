import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../../core/config';
import { NotificationService } from '../services/notificationService';

export class NotificationController {
  /**
   * Établit une connexion Server-Sent Events pour les notifications en temps réel
   * GET /api/v1/admin/notifications/stream
   * Supporte l'authentification via query param (token=...) car SSE ne supporte pas les headers
   */
  streamNotifications = (req: Request, res: Response): void => {
    try {
      // Extraire le token soit du header Authorization, soit du query param
      const authHeader = req.headers.authorization;
      let token =
        authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.substring(7)
          : (req.query.token as string);

      if (!token) {
        res.status(401).json({
          success: false,
          message: 'Token manquant. Utilisez ?token=xxx ou Authorization header',
        });
        return;
      }

      // Vérifier le token
      const decoded = jwt.verify(token, config.jwt.accessTokenSecret) as any;

      // Vérifier que c'est un admin
      if (decoded.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Accès réservé aux administrateurs',
        });
        return;
      }

      // Générer un ID unique pour ce client
      const clientId = `admin_${decoded.userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Ajouter ce client à la liste des clients SSE (la cleanup est gérée automatiquement)
      NotificationService.addClient(clientId, res);

      // Le cleanup est géré automatiquement par le service via res.on('close')
    } catch (error: any) {
      console.error("Erreur lors de l'établissement du stream SSE:", error);
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        res.status(401).json({
          success: false,
          message: 'Token invalide ou expiré',
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Erreur interne du serveur',
        });
      }
    }
  };

  /**
   * Test endpoint pour envoyer une notification de test
   * POST /api/v1/admin/notifications/test
   */
  sendTestNotification = (req: Request, res: Response): void => {
    try {
      NotificationService.notifySystem('Ceci est une notification de test', {
        test: true,
        timestamp: new Date().toISOString(),
      });

      res.json({
        success: true,
        message: 'Notification de test envoyée',
      });
    } catch (error) {
      console.error("Erreur lors de l'envoi de la notification de test:", error);
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi de la notification",
      });
    }
  };
}
