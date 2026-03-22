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

  /**
   * Récupère les notifications depuis la base de données
   * GET /api/v1/admin/notifications
   */
  getNotifications = async (req: Request, res: Response): Promise<void> => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const includeRead = req.query.include_read !== 'false';
      
      const notifications = await NotificationService.getNotifications(limit, includeRead);
      const unreadCount = await NotificationService.getUnreadCount();

      res.json({
        success: true,
        data: {
          notifications,
          unreadCount,
        },
      });
    } catch (error) {
      console.error('Erreur lors de la récupération des notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des notifications',
      });
    }
  };

  /**
   * Marque une notification comme lue
   * PATCH /api/v1/admin/notifications/:id/read
   */
  markAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      await NotificationService.markAsRead(id);

      res.json({
        success: true,
        message: 'Notification marquée comme lue',
      });
    } catch (error) {
      console.error('Erreur lors du marquage de la notification:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors du marquage de la notification',
      });
    }
  };

  /**
   * Marque toutes les notifications comme lues
   * PATCH /api/v1/admin/notifications/read-all
   */
  markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    try {
      await NotificationService.markAllAsRead();

      res.json({
        success: true,
        message: 'Toutes les notifications marquée comme lues',
      });
    } catch (error) {
      console.error('Erreur lors du marquage des notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors du marquage des notifications',
      });
    }
  };
}
