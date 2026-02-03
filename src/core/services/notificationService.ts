import axios from 'axios';
import logger from '../utils/logger';

export interface NotificationPayload {
  title: string;
  message: string;
  level: 'info' | 'warning' | 'error' | 'success';
  data?: Record<string, any>;
  timestamp?: Date;
}

export interface NotificationConfig {
  slack?: {
    webhookUrl: string;
    channel?: string;
    username?: string;
  };
  discord?: {
    webhookUrl: string;
    username?: string;
    avatarUrl?: string;
  };
}

class NotificationService {
  private config: NotificationConfig;

  constructor() {
    this.config = {
      slack: {
        webhookUrl: process.env.SLACK_WEBHOOK_URL || '',
        channel: process.env.SLACK_CHANNEL || '#alerts',
        username: process.env.SLACK_USERNAME || 'IKIGA-Market-Bot',
      },
      discord: {
        webhookUrl: process.env.DISCORD_WEBHOOK_URL || '',
        username: process.env.DISCORD_USERNAME || 'IKIGA-Market-Bot',
        avatarUrl: process.env.DISCORD_AVATAR_URL,
      },
    };
  }

  /**
   * Envoie une notification d'alerte système
   */
  async sendAlert(payload: NotificationPayload): Promise<void> {
    try {
      await Promise.allSettled([
        this.sendSlackNotification(payload),
        this.sendDiscordNotification(payload),
      ]);
    } catch (error) {
      logger.error('Failed to send notifications:', error);
    }
  }

  /**
   * Envoie une notification Slack
   */
  private async sendSlackNotification(payload: NotificationPayload): Promise<void> {
    if (!this.config.slack?.webhookUrl) {
      return; // Slack non configuré
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const color = this.getColorForLevel(payload.level);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const timestamp = payload.timestamp || new Date();

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const slackPayload = {
      channel: this.config.slack.channel,
      username: this.config.slack.username,
      attachments: [
        {
          color,
          title: payload.title,
          text: payload.message,
          fields: payload.data
            ? Object.entries(payload.data).map(([key, value]) => ({
                title: key,
                value: String(value),
                short: true,
              }))
            : [],
          footer: 'IKIGAÏ Market Backend',
          ts: Math.floor(timestamp.getTime() / 1000),
        },
      ],
    };

    try {
      await axios.post(this.config.slack.webhookUrl, slackPayload, {
        timeout: 5000,
        headers: { 'Content-Type': 'application/json' },
      });
      logger.info('Slack notification sent successfully');
    } catch (error) {
      logger.warn('Failed to send Slack notification:', (error as Error).message);
    }
  }

  /**
   * Envoie une notification Discord
   */
  private async sendDiscordNotification(payload: NotificationPayload): Promise<void> {
    if (!this.config.discord?.webhookUrl) {
      return; // Discord non configuré
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const color = this.getDiscordColorForLevel(payload.level);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const timestamp = payload.timestamp || new Date();

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const discordPayload = {
      username: this.config.discord.username,
      avatar_url: this.config.discord.avatarUrl,
      embeds: [
        {
          title: payload.title,
          description: payload.message,
          color,
          fields: payload.data
            ? Object.entries(payload.data).map(([key, value]) => ({
                name: key,
                value: String(value),
                inline: true,
              }))
            : [],
          footer: {
            text: 'IKIGAÏ Market Backend',
          },
          timestamp: timestamp.toISOString(),
        },
      ],
    };

    try {
      await axios.post(this.config.discord.webhookUrl, discordPayload, {
        timeout: 5000,
        headers: { 'Content-Type': 'application/json' },
      });
      logger.info('Discord notification sent successfully');
    } catch (error) {
      logger.warn('Failed to send Discord notification:', (error as Error).message);
    }
  }

  /**
   * Envoie une notification d'erreur critique
   */
  async sendErrorAlert(error: Error, context?: Record<string, any>): Promise<void> {
    await this.sendAlert({
      title: '🚨 Erreur Critique Système',
      message: `Une erreur critique s'est produite: ${error.message}`,
      level: 'error',
      data: {
        ...context,
        stack: error.stack?.substring(0, 500), // Limiter la taille
      },
    });
  }

  /**
   * Envoie une notification de métriques système
   */
  async sendSystemMetrics(metrics: Record<string, any>): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const hasWarnings = Object.values(metrics).some(
      (value: any) => typeof value === 'number' && value > 80 // CPU > 80%, etc.
    );

    await this.sendAlert({
      title: '📊 Métriques Système',
      message: 'Rapport périodique des métriques système',
      level: hasWarnings ? 'warning' : 'info',
      data: metrics,
    });
  }

  /**
   * Envoie une notification de nouvelle commande
   */
  async sendNewOrderAlert(orderData: {
    orderId: string;
    userId: string;
    total: number;
    paymentMethod: string;
  }): Promise<void> {
    await this.sendAlert({
      title: '🛒 Nouvelle Commande',
      message: `Nouvelle commande reçue #${orderData.orderId}`,
      level: 'success',
      data: {
        'ID Commande': orderData.orderId,
        Utilisateur: orderData.userId,
        Montant: `${orderData.total} XOF`,
        Paiement: orderData.paymentMethod,
      },
    });
  }

  /**
   * Envoie une notification de paiement échoué
   */
  async sendPaymentFailedAlert(paymentData: {
    orderId: string;
    userId: string;
    amount: number;
    reason: string;
  }): Promise<void> {
    await this.sendAlert({
      title: '❌ Échec de Paiement',
      message: `Le paiement de la commande #${paymentData.orderId} a échoué`,
      level: 'error',
      data: {
        'ID Commande': paymentData.orderId,
        Utilisateur: paymentData.userId,
        Montant: `${paymentData.amount} XOF`,
        Raison: paymentData.reason,
      },
    });
  }

  /**
   * Envoie une notification de sécurité
   */
  async sendSecurityAlert(securityData: {
    type: string;
    ip?: string;
    userId?: string;
    details: string;
  }): Promise<void> {
    await this.sendAlert({
      title: '🔒 Alerte Sécurité',
      message: `Incident de sécurité détecté: ${securityData.type}`,
      level: 'error',
      data: {
        Type: securityData.type,
        IP: securityData.ip || 'N/A',
        Utilisateur: securityData.userId || 'N/A',
        Détails: securityData.details,
      },
    });
  }

  /**
   * Couleur Slack selon le niveau
   */
  private getColorForLevel(level: string): string {
    switch (level) {
      case 'error':
        return 'danger';
      case 'warning':
        return 'warning';
      case 'success':
        return 'good';
      default:
        return '#4285F4'; // Bleu pour info
    }
  }

  /**
   * Couleur Discord selon le niveau (entier)
   */
  private getDiscordColorForLevel(level: string): number {
    switch (level) {
      case 'error':
        return 0xff0000; // Rouge
      case 'warning':
        return 0xffa500; // Orange
      case 'success':
        return 0x00ff00; // Vert
      default:
        return 0x4285f4; // Bleu pour info
    }
  }

  /**
   * Vérifie si les notifications sont configurées
   */
  isConfigured(): boolean {
    return !!(this.config.slack?.webhookUrl || this.config.discord?.webhookUrl);
  }

  /**
   * Test des notifications
   */
  async testNotifications(): Promise<void> {
    await this.sendAlert({
      title: '🧪 Test de Notifications',
      message: 'Ceci est un test des systèmes de notifications',
      level: 'info',
      data: {
        Timestamp: new Date().toISOString(),
        Environment: process.env.NODE_ENV || 'development',
      },
    });
  }
}

// Export singleton
export const notificationService = new NotificationService();
export default notificationService;
