import { Response } from 'express';
import { prisma } from '../../../core/prisma/client';

export interface NotificationData {
  id: string;
  type: 'order' | 'payment' | 'user' | 'system';
  title: string;
  message: string;
  data?: any;
  timestamp: Date;
  read?: boolean;
}

export class NotificationService {
  private static clients = new Map<string, Response>();

  /**
   * Sauvegarde une notification dans la base de données
   */
  static async saveNotification(notification: Omit<NotificationData, 'id' | 'timestamp' | 'read'>): Promise<NotificationData> {
    try {
      const saved = await prisma.adminNotification.create({
        data: {
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data || {},
          is_read: false,
        },
      });
      
      return {
        id: saved.id,
        type: saved.type as NotificationData['type'],
        title: saved.title,
        message: saved.message,
        data: saved.data,
        timestamp: saved.created_at,
        read: saved.is_read,
      };
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la notification:', error);
      return {
        id: `notif_${Date.now()}`,
        timestamp: new Date(),
        read: false,
        ...notification,
      };
    }
  }

  /**
   * Récupère les notifications depuis la base de données
   */
  static async getNotifications(limit = 50, includeRead = true): Promise<NotificationData[]> {
    try {
      const notifications = await prisma.adminNotification.findMany({
        where: includeRead ? undefined : { is_read: false },
        orderBy: { created_at: 'desc' },
        take: limit,
      });
      
      return notifications.map(n => ({
        id: n.id,
        type: n.type as NotificationData['type'],
        title: n.title,
        message: n.message,
        data: n.data,
        timestamp: n.created_at,
        read: n.is_read,
      }));
    } catch (error) {
      console.error('Erreur lors de la récupération des notifications:', error);
      return [];
    }
  }

  /**
   * Marque une notification comme lue
   */
  static async markAsRead(notificationId: string): Promise<void> {
    try {
      await prisma.adminNotification.update({
        where: { id: notificationId },
        data: { is_read: true },
      });
    } catch (error) {
      console.error('Erreur lors du marquage de la notification:', error);
    }
  }

  /**
   * Marque toutes les notifications comme lues
   */
  static async markAllAsRead(): Promise<void> {
    try {
      await prisma.adminNotification.updateMany({
        where: { is_read: false },
        data: { is_read: true },
      });
    } catch (error) {
      console.error('Erreur lors du marquage des notifications:', error);
    }
  }

  /**
   * Compte les notifications non lues
   */
  static async getUnreadCount(): Promise<number> {
    try {
      return await prisma.adminNotification.count({
        where: { is_read: false },
      });
    } catch (error) {
      console.error('Erreur lors du comptage des notifications:', error);
      return 0;
    }
  }

  /**
   * Envoie une notification à tous les admins connectés ET la sauvegarde en base
   */
  static async sendToAdmins(notification: Omit<NotificationData, 'id' | 'timestamp'>) {
    // Sauvegarder en base de données
    const savedNotification = await this.saveNotification(notification);

    const fullNotification: NotificationData = {
      ...savedNotification,
      timestamp: savedNotification.timestamp,
      read: savedNotification.read,
    };

    // Envoyer à tous les clients SSE connectés
    for (const [clientId, res] of this.clients) {
      try {
        res.write(`data: ${JSON.stringify(fullNotification)}\n\n`);
      } catch (error) {
        // Client déconnecté, supprimer de la liste
        this.clients.delete(clientId);
      }
    }

    console.log(`📢 Notification envoyée et sauvegardée: ${notification.title}`);
  }

  /**
   * Ajoute un client SSE
   */
  static addClient(clientId: string, res: Response) {
    this.clients.set(clientId, res);

    // Configurer les headers SSE
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      // Pas d'en-têtes CORS ici : le middleware cors global pose l'origine autorisée
      // et Allow-Credentials. Un '*' ferait rejeter le flux par le navigateur (cookies).
      'X-Accel-Buffering': 'no',
    });

    // Envoyer un message de connexion
    res.write(
      `data: ${JSON.stringify({
        type: 'connection',
        message: 'Connected to notification service',
      })}\n\n`
    );

    // Battement toutes les 25 s : garde la connexion ouverte derrière Nginx et
    // révèle les clients disparus (l'écriture échoue et le client est retiré).
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        this.clients.delete(clientId);
      }
    }, 25_000);
    heartbeat.unref?.();

    // Supprimer le client quand il se déconnecte
    res.on('close', () => {
      clearInterval(heartbeat);
      this.clients.delete(clientId);
      console.log(`👋 Client SSE déconnecté: ${clientId}`);
    });

    console.log(`🔗 Nouveau client SSE connecté: ${clientId} (${this.clients.size} clients)`);
  }

  /**
   * Notification pour une nouvelle commande
   */
  static notifyNewOrder(orderId: string, customerName: string, total: number) {
    this.sendToAdmins({
      type: 'order',
      title: 'Nouvelle commande',
      message: `${customerName} a passé une commande de ${total.toLocaleString()} FCFA`,
      data: { orderId, customerName, total },
    });
  }

  /**
   * Notification pour un paiement réussi
   */
  static notifyPaymentSuccess(orderId: string, amount: number, method: string) {
    this.sendToAdmins({
      type: 'payment',
      title: 'Paiement réussi',
      message: `Paiement de ${amount.toLocaleString()} FCFA reçu (${method})`,
      data: { orderId, amount, method },
    });
  }

  /**
   * Notification pour rupture de stock
   */
  static notifyStockAlert(message: string, products: Array<{ name: string }>) {
    this.sendToAdmins({
      type: 'system',
      title: '⚠️ Alerte Stock',
      message: message,
      data: { products },
    });
  }

  /**
   * Notification pour un nouvel utilisateur
   */
  static notifyNewUser(userName: string, phone: string) {
    return this.sendToAdmins({
      type: 'user',
      title: 'Nouveau client',
      message: `${userName} a créé un compte (${phone})`,
      data: { userName, phone },
    });
  }

  /**
   * Notification système
   */
  static notifySystem(message: string, data?: any) {
    this.sendToAdmins({
      type: 'system',
      title: 'Notification système',
      message,
      data,
    });
  }

  /**
   * Obtient le nombre de clients connectés
   */
  static getConnectedClientsCount(): number {
    return this.clients.size;
  }
}
