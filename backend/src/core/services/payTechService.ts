import axios, { AxiosResponse } from 'axios';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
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

  }

  /**
   * Vérifie si PayTech est correctement configuré
   */
  isConfigured(): boolean {
    // Les valeurs d'exemple des fichiers .env (your_..., votre_...) ne comptent pas comme configurées.
    const isReal = (value: string) => !!value && !/^(your|votre)_/i.test(value);
    return isReal(this.config.apiKey) && isReal(this.config.secretKey);
  }

  /**
   * Initialise un paiement PayTech
   */
  async initializePayment(paymentData: PaymentData): Promise<PayTechResponse> {
    try {
      // Hors production, on simule le paiement si PayTech n'est pas configuré ou si l'IPN
      // n'est pas joignable en HTTPS (PayTech l'exige) : cas typique du développement local.
      const cannotReachIpn = !paymentData.callback_url.startsWith('https://');
      if (!this.isConfigured() || (config.nodeEnv !== 'production' && cannotReachIpn)) {
        if (config.nodeEnv === 'production') {
          throw new AppError(
            'Service de paiement PayTech non configuré',
            ResponseCodes.PAYMENT_FAILED,
            503
          );
        }

        console.warn('⚠️ Paiement simulé (développement local) : aucune transaction PayTech réelle');
        return {
          success: true,
          response_code: '00',
          response_text: 'Paiement simulé (PayTech non configuré)',
          token: `DEV-${Date.now()}`,
          payment_url: `${config.frontendUrl || 'http://localhost:3000'}/order-confirmation/${paymentData.custom_data?.order_id ?? ''}`,
        };
      }

      // Préparer les données pour PayTech
      const payload = {
        item_name: paymentData.description,
        item_price: paymentData.amount,
        currency: paymentData.currency,
        ref_command: `CMD-${paymentData.custom_data?.order_id ?? 'X'}-${Date.now()}`,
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
   * Vérifie l'authenticité d'une notification IPN PayTech.
   *
   * PayTech n'envoie pas d'en-tête de signature : l'authentification se fait
   * dans le corps de la requête, de deux manières (on accepte l'une ou l'autre) :
   *  - `hmac_compute` = HMAC-SHA256(`${montant}|${ref_command}|${api_key}`, api_secret)
   *  - `api_key_sha256` / `api_secret_sha256` = SHA256 des clés API du marchand
   */
  verifyIpn(payload: any): boolean {
    if (!this.isConfigured()) {
      console.warn('⚠️ IPN PayTech reçu alors que PayTech n\'est pas configuré');
      return config.nodeEnv !== 'production';
    }
    if (!payload || typeof payload !== 'object') return false;

    const safeEqual = (a: string, b: string): boolean => {
      const ba = Buffer.from(String(a));
      const bb = Buffer.from(String(b));
      return ba.length === bb.length && timingSafeEqual(ba, bb);
    };

    if (payload.hmac_compute) {
      const amount = payload.final_item_price ?? payload.item_price;
      const message = `${amount}|${payload.ref_command}|${this.config.apiKey}`;
      const expected = createHmac('sha256', this.config.secretKey).update(message).digest('hex');
      if (safeEqual(payload.hmac_compute, expected)) return true;
    }

    if (payload.api_key_sha256 && payload.api_secret_sha256) {
      const keyHash = createHash('sha256').update(this.config.apiKey).digest('hex');
      const secretHash = createHash('sha256').update(this.config.secretKey).digest('hex');
      return safeEqual(payload.api_key_sha256, keyHash) && safeEqual(payload.api_secret_sha256, secretHash);
    }

    return false;
  }

  /**
   * Décode le champ `custom_field` (JSON brut ou JSON encodé en base64).
   */
  parseCustomField(raw: unknown): Record<string, any> {
    if (!raw) return {};
    if (typeof raw === 'object') return raw as Record<string, any>;
    const text = String(raw);
    try {
      return JSON.parse(text);
    } catch {
      try {
        return JSON.parse(Buffer.from(text, 'base64').toString('utf8'));
      } catch {
        return {};
      }
    }
  }

  /**
   * Vérifie et interprète une notification IPN PayTech.
   * Lève une AppError 401 si la notification n'est pas authentique.
   */
  processCallback(callbackData: any): {
    status: 'completed' | 'cancelled' | 'failed' | 'processing';
    token: string;
    orderId?: string;
    amount?: number;
    refCommand?: string;
  } {
    if (!this.verifyIpn(callbackData)) {
      throw new AppError('Notification de paiement non authentique', ResponseCodes.UNAUTHORIZED, 401);
    }

    const { type_event, token, ref_command } = callbackData;
    if (!type_event || !token) {
      throw new AppError('Données de callback invalides', ResponseCodes.BAD_REQUEST, 400);
    }

    const statusByEvent: Record<string, 'completed' | 'cancelled' | 'processing'> = {
      sale_complete: 'completed',
      sale_canceled: 'cancelled',
      sale_cancelled: 'cancelled',
      sale_pending: 'processing',
    };

    const custom = this.parseCustomField(callbackData.custom_field);
    const rawAmount = callbackData.initial_item_price ?? callbackData.item_price;

    return {
      status: statusByEvent[type_event] ?? 'failed',
      token: String(token),
      orderId: custom.order_id ? String(custom.order_id) : undefined,
      amount: rawAmount !== undefined ? Number(rawAmount) : undefined,
      refCommand: ref_command ? String(ref_command) : undefined,
    };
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
