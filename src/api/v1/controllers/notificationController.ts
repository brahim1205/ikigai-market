import { Request, Response } from 'express';
import { NotificationService } from '../services/notificationService';

export class NotificationController {
  /**
   * Établit une connexion Server-Sent Events pour les notifications en temps réel
   * GET /api/v1/admin/notifications/stream
   * Route protégée via middlewares authenticate + authorize('admin')
   */
  streamNotifications = (req: Request, res: Response): void => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Utilisateur non authentifié',
        });
        return;
      }

      // CORS headers for SSE - Utiliser l'origine dynamique
      const origin = req.headers.origin || '*';
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');

      // Générer un ID unique pour ce client
      const clientId = `admin_${req.user.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Ajouter ce client à la liste des clients SSE (la cleanup est gérée automatiquement)
      NotificationService.addClient(clientId, res);

      // Le cleanup est géré automatiquement par le service via res.on('close')
    } catch (error: any) {
      console.error("Erreur lors de l'établissement du stream SSE:", error);
      res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
      });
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
