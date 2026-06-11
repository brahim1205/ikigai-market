import axios, { AxiosResponse } from 'axios';
import { createHmac, timingSafeEqual } from 'crypto';
import { config } from '../config';
import { AppError } from '../errors/AppError';
import { ResponseCodes } from '../enums/responseCodes';

interface PayTechConfig {
  apiKey: string;
  secretKey: string;
  webhookSecret: string;
  baseUrl: string;
}

interface PaymentData {
  amount: number;
  currency: string;
  description: string;
  callback_url: string;
  return_url: string;
  cancel_url: string;
  channels: string[];
  customer: {
    name: string;
    email?: string;
    phone?: string;
  };
  custom_data?: any;
}

interface PayTechResponse {
  success: boolean;
  response_code: string;
  response_text: string;
  token?: string;
  payment_url?: string;
  response?: any;
}

export class PayTechService {
  private config: PayTechConfig;

  constructor() {
    this.config = {
      apiKey: config.paytech?.apiKey || '',
      secretKey: config.paytech?.secretKey || '',
      webhookSecret: config.paytech?.webhookSecret || '',
      baseUrl: config.paytech?.baseUrl || 'https://paytech.sn/api',
    };

    if (!this.config.apiKey || !this.config.secretKey) {
      console.warn(
        '⚠️ Configuration PayTech manquante - Les paiements PayTech ne fonctionneront pas'
      );
      console.warn('   Variables requises: PAYTECH_API_KEY, PAYTECH_SECRET_KEY');
    }

    if (!this.config.webhookSecret) {
      console.warn(
        '⚠️ PAYTECH_WEBHOOK_SECRET non configuré - La vérification de signature des webhooks sera désactivée'
      );
    }
  }

  /**
   * Vérifie si PayTech est correctement configuré
   */
  isConfigured(): boolean {
    return !!(this.config.apiKey && this.config.secretKey);
  }

  /**
   * Initialise un paiement PayTech
   */
  async initializePayment(paymentData: PaymentData): Promise<PayTechResponse> {
    try {
      // 🚨 DÉVELOPPEMENT : Bypass seulement si PayTech n'est pas configuré
      if (!this.isConfigured()) {
        if (config.nodeEnv === 'production') {
          throw new AppError(
            'Service de paiement PayTech non configuré',
            ResponseCodes.PAYMENT_FAILED,
            503
          );
        }

        console.warn('🚨 PAYTECH NON CONFIGURÉ : Paiement simulé pour les tests');
        return {
          success: true,
          response_code: '00',
          response_text: 'Paiement simulé (PayTech non configuré)',
          token: `DEV-${Date.now()}`,
          payment_url: `${config.frontendUrl || 'http://localhost:3000'}/order-success/dev-${Date.now()}`,
        };
      }

      // Préparer les données pour PayTech
      const payload = {
        item_name: paymentData.description,
        item_price: paymentData.amount,
        currency: paymentData.currency,
        ref_command: `CMD-${Date.now()}`,
        command_name: paymentData.description,
        env: config.nodeEnv === 'production' ? 'prod' : 'test',
        success_url: paymentData.return_url,
        cancel_url: paymentData.cancel_url,
        ipn_url: paymentData.callback_url,
        custom_field: JSON.stringify(paymentData.custom_data || {}),
        customer_name: paymentData.customer.name,
        customer_email: paymentData.customer.email || '',
        customer_phone: paymentData.customer.phone || '',
      };

      const response: AxiosResponse = await axios.post(
        `${this.config.baseUrl}/payment/request-payment`,
        payload,
        {
          headers: {
            API_KEY: this.config.apiKey,
            API_SECRET: this.config.secretKey,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.success === 1) {
        return {
          success: true,
          response_code: '00',
          response_text: 'Paiement initialisé avec succès',
          token: response.data.token,
          payment_url: response.data.redirect_url,
          response: response.data,
        };
      } else {
        throw new AppError(
          response.data.message || "Erreur lors de l'initialisation du paiement",
          ResponseCodes.PAYMENT_FAILED,
          400
        );
      }
    } catch (error: any) {
      console.error('Erreur PayTech initializePayment:', error.response?.data || error.message);

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        "Erreur lors de l'initialisation du paiement PayTech",
        ResponseCodes.PAYMENT_FAILED,
        500
      );
    }
  }

  /**
   * Vérifie le statut d'un paiement
   */
  async checkPaymentStatus(token: string): Promise<PayTechResponse> {
    try {
      const response: AxiosResponse = await axios.post(
        `${this.config.baseUrl}/payment/check-status`,
        { token },
        {
          headers: {
            API_KEY: this.config.apiKey,
            API_SECRET: this.config.secretKey,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        success: response.data.success === 1,
        response_code: response.data.status || '00',
        response_text: response.data.message || 'Statut vérifié',
        response: response.data,
      };
    } catch (error: any) {
      console.error('Erreur PayTech checkPaymentStatus:', error.response?.data || error.message);

      throw new AppError(
        'Erreur lors de la vérification du statut du paiement',
        ResponseCodes.PAYMENT_FAILED,
        500
      );
    }
  }

  /**
   * Vérifie la signature HMAC du webhook PayTech
   * PROTECTION CONTRE LES APPELS FRAUDULEUX
   */
  verifyWebhookSignature(payload: any, signature: string | undefined): boolean {
    // Si pas de webhookSecret configuré, on log un avertissement
    if (!this.config.webhookSecret) {
      console.warn('⚠️ Vérification de signature webhooks désactivée (pas de webhookSecret)');
      return config.nodeEnv !== 'production';
    }

    // Si pas de signature fournie, rejeter
    if (!signature) {
      console.warn('⚠️ Webhook PayTech sans signature - rejet');
      return false;
    }

    // Créer la signature attendue
    const payloadString = JSON.stringify(payload);
    const expectedSignature = createHmac('sha256', this.config.webhookSecret)
      .update(payloadString)
      .digest('hex');

    // Comparaison timing-safe
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (signatureBuffer.length !== expectedBuffer.length) {
      console.warn('⚠️ Longueur de signature webhook invalide');
      return false;
    }

    return timingSafeEqual(signatureBuffer, expectedBuffer);
  }

  /**
   * Génère une signature pour un webhook (utile pour les tests)
   */
  generateWebhookSignature(payload: any): string {
    const payloadString = JSON.stringify(payload);
    return createHmac('sha256', this.config.webhookSecret || 'dev-secret')
      .update(payloadString)
      .digest('hex');
  }

  /**
   * Traite le callback PayTech avec vérification de signature
   */
  async processCallback(
    callbackData: any,
    signature?: string
  ): Promise<{
    success: boolean;
    status: string;
    transaction_id?: string;
    payment_reference?: string;
  }> {
    try {
      // 🚨 SÉCURITÉ: Vérifier la signature du webhook
      const isValidSignature = this.verifyWebhookSignature(callbackData, signature);

      if (!isValidSignature) {
        console.error('🔒 Tentative de webhook frauduleux détectée');
        throw new AppError('Signature webhook invalide', ResponseCodes.UNAUTHORIZED, 401);
      }

      // PayTech envoie les données dans le corps de la requête
      const { type_event, token, custom_field } = callbackData;

      if (!type_event || !token) {
        throw new AppError('Données de callback invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      let paymentStatus = 'failed';
      if (type_event === 'sale_complete') {
        paymentStatus = 'completed';
      } else if (type_event === 'sale_pending') {
        paymentStatus = 'processing';
      } else if (type_event === 'sale_canceled') {
        paymentStatus = 'cancelled';
      }

      console.log(`✅ Webhook PayTech traité: ${type_event} pour commande ${token}`);

      return {
        success: paymentStatus === 'completed',
        status: paymentStatus,
        transaction_id: token,
        payment_reference: token,
      };
    } catch (error: any) {
      console.error('Erreur PayTech processCallback:', error);

      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        'Erreur lors du traitement du callback PayTech',
        ResponseCodes.PAYMENT_FAILED,
        500
      );
    }
  }

  /**
   * Annule un paiement
   */
  async cancelPayment(token: string): Promise<boolean> {
    try {
      // PayTech ne permet pas d'annuler directement un paiement
      // On peut seulement vérifier le statut
      const status = await this.checkPaymentStatus(token);
      return status.success;
    } catch (error) {
      console.error("Erreur lors de l'annulation du paiement:", error);
      return false;
    }
  }

  /**
   * Valide les données de paiement
   */
  validatePaymentData(data: PaymentData): void {
    if (!data.amount || data.amount <= 0) {
      throw new AppError('Montant invalide', ResponseCodes.BAD_REQUEST, 400);
    }

    if (!data.currency) {
      throw new AppError('Devise requise', ResponseCodes.BAD_REQUEST, 400);
    }

    if (!data.description) {
      throw new AppError('Description requise', ResponseCodes.BAD_REQUEST, 400);
    }

    if (!data.callback_url || !data.return_url || !data.cancel_url) {
      throw new AppError('URLs de callback requises', ResponseCodes.BAD_REQUEST, 400);
    }

    if (!data.channels || data.channels.length === 0) {
      throw new AppError('Canaux de paiement requis', ResponseCodes.BAD_REQUEST, 400);
    }

    if (!data.customer || !data.customer.name) {
      throw new AppError('Informations client requises', ResponseCodes.BAD_REQUEST, 400);
    }
  }

  /**
   * Génère l'URL de paiement pour Orange Money
   */
  getOrangeMoneyUrl(token: string): string {
    // PayTech utilise généralement la même URL pour tous les moyens de paiement
    return `https://paytech.sn/payment/${token}`;
  }

  /**
   * Génère l'URL de paiement pour Wave
   */
  getWaveUrl(token: string): string {
    // PayTech utilise généralement la même URL pour tous les moyens de paiement
    return `https://paytech.sn/payment/${token}`;
  }

  /**
   * Génère l'URL de paiement pour paiement à la livraison
   */
  getCashOnDeliveryUrl(orderId: string): string {
    // Pour le paiement à la livraison, on peut rediriger vers une page de confirmation
    return `${config.frontendUrl || 'http://localhost:3000'}/order-confirmation/${orderId}`;
  }
}
