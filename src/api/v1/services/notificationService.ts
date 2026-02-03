import { Response } from 'express';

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
   * Envoie une notification à tous les admins connectés
   */
  static sendToAdmins(notification: Omit<NotificationData, 'id' | 'timestamp'>) {
    const fullNotification: NotificationData = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false,
      ...notification,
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

    console.log(`📢 Notification envoyée aux admins: ${notification.title}`);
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
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    });

    // Envoyer un message de connexion
    res.write(
      `data: ${JSON.stringify({
        type: 'connection',
        message: 'Connected to notification service',
      })}\n\n`
    );

    // Supprimer le client quand il se déconnecte
    res.on('close', () => {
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
   * Notification pour un nouvel utilisateur
   */
  static notifyNewUser(userName: string, phone: string) {
    this.sendToAdmins({
      type: 'user',
      title: 'Nouvel utilisateur',
      message: `${userName} s'est inscrit (${phone})`,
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
