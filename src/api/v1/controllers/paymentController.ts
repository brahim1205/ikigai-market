import { Request, Response } from 'express';
import crypto from 'crypto';
import { PayTechService } from '../../../core/services/payTechService';
import { OrderService } from '../services/orderService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { config } from '../../../core/config';
import { successResponse } from '../../../core/utils/responseFormatter';

export class PaymentController {
  private payTechService: PayTechService;
  private orderService: OrderService;

  constructor() {
    this.payTechService = new PayTechService();
    this.orderService = new OrderService();
  }

  // POST /api/v1/payments/initialize
  initializePayment = async (req: Request, res: Response) => {
    try {
      const { order_id, payment_method } = req.body;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const userId = (req as any).user.id;

      if (!order_id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // Récupérer la commande
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const order = await this.orderService.getOrderById(order_id);

      // Vérifier que la commande appartient à l'utilisateur
      if (order.data.user.id !== userId) {
        throw new AppError('Accès non autorisé à cette commande', ResponseCodes.FORBIDDEN, 403);
      }

      // Vérifier que la commande n'est pas déjà payée
      if (order.data.payment_status === 'completed') {
        throw new AppError('Cette commande est déjà payée', ResponseCodes.ORDER_ALREADY_PAID, 400);
      }

      // Vérifier que la méthode de paiement est supportée
      if (!['orange_money', 'wave'].includes(payment_method)) {
        throw new AppError('Méthode de paiement non supportée', ResponseCodes.BAD_REQUEST, 400);
      }

      // Vérifier que PayDunya est configuré
      if (!this.payTechService.isConfigured()) {
        throw new AppError(
          "Service de paiement PayDunya non configuré. Contactez l'administrateur.",
          ResponseCodes.PAYMENT_FAILED,
          503
        );
      }

      // Pour les paiements PayDunya (Orange Money, Wave)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const paymentData = {
        amount: Number(order.data.total),
        currency: 'XOF', // Franc CFA
        description: `Commande #${order.data.id} - Ikigai Market`,
        callback_url: `${config.frontendUrl}/api/v1/payments/callback`,
        return_url: `${config.frontendUrl}/order-confirmation/${order_id}`,
        cancel_url: `${config.frontendUrl}/checkout`,
        channels: payment_method === 'orange_money' ? ['orange-money-senegal'] : ['wave-senegal'],
        customer: {
          name: order.data.user.full_name || 'Client Ikigai Market',
          email: order.data.user.email,
          phone: order.data.user.phone,
        },
        custom_data: {
          order_id: order_id,
          user_id: userId,
        },
      };

      // Valider les données de paiement
      this.payTechService.validatePaymentData(paymentData);

      // Initialiser le paiement
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const paymentResult = await this.payTechService.initializePayment(paymentData);

      if (paymentResult.success && paymentResult.token) {
        // Mettre à jour le statut de paiement en processing
        await this.orderService.updatePaymentStatus(
          order_id,
          'processing',
          paymentResult.token,
          paymentResult.token
        );

        // Générer l'URL de paiement selon la méthode
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        let paymentUrl = paymentResult.payment_url;
        if (payment_method === 'orange_money') {
          paymentUrl = this.payTechService.getOrangeMoneyUrl(paymentResult.token);
        } else if (payment_method === 'wave') {
          paymentUrl = this.payTechService.getWaveUrl(paymentResult.token);
        }

        res.json(
          successResponse({
            payment_url: paymentUrl,
            payment_token: paymentResult.token,
            payment_method: payment_method,
            status: 'processing',
          })
        );
      } else {
        throw new AppError(
          "Échec de l'initialisation du paiement",
          ResponseCodes.PAYMENT_FAILED,
          400
        );
      }
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/payments/callback
  handleCallback = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const callbackData = req.body;

      console.log('PayDunya Callback:', callbackData);

      // 🔒 SÉCURITÉ: Vérifier la signature HMAC du callback
      const signature = req.headers['x-paydunya-signature'] as string;
      if (!this.verifyCallbackSignature(req.body, signature)) {
        console.error('Signature HMAC invalide du callback PayDunya');
        // Ne pas révéler que la signature est invalide pour éviter les attaques
        res.status(200).json({ success: true, message: 'Callback reçu' });
        return;
      }

      // Traiter le callback
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.payTechService.processCallback(callbackData);

      if (result.success && callbackData.data?.custom_data?.order_id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const orderId = callbackData.data.custom_data.order_id;

        // Mettre à jour le statut de la commande
        await this.orderService.updatePaymentStatus(
          orderId,
          result.status,
          result.payment_reference,
          result.transaction_id
        );

        // Si paiement réussi, mettre à jour le statut de la commande
        if (result.status === 'completed') {
          await this.orderService.updateOrderStatus(orderId, 'processing');
        }
      }

      // Répondre à PayDunya
      res.json({ success: true });
    } catch (error) {
      console.error('Erreur callback PayDunya:', error);
      res.status(500).json({ success: false, error: 'Erreur interne' });
    }
  };

  /**
   * Vérifie la signature HMAC du callback PayDunya
   */
  private verifyCallbackSignature(body: any, signature?: string): boolean {
    // Si pas de signature configurée, accepter le callback (mode développement)
    const webhookSecret = config.paytech.webhookSecret;
    if (!webhookSecret) {
      console.log('Mode développement: signature non vérifiée');
      return true;
    }

    // Si pas de signature dans la requête, rejeter
    if (!signature) {
      console.error('Pas de signature dans le callback');
      return false;
    }

    try {
      // Créer la signature à partir du body
      const payload = JSON.stringify(body);
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(payload)
        .digest('hex');

      // Comparer les signatures de manière constante pour éviter les attaques temporelles
      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );
    } catch (error) {
      console.error('Erreur lors de la vérification de la signature:', error);
      return false;
    }
  }

  // GET /api/v1/payments/status/:orderId
  checkPaymentStatus = async (req: Request, res: Response) => {
    try {
      const { orderId } = req.params;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const userId = (req as any).user.id;

      if (!orderId) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // Récupérer la commande
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const order = await this.orderService.getOrderById(orderId);

      // Vérifier que la commande appartient à l'utilisateur
      if (order.data.user.id !== userId) {
        throw new AppError('Accès non autorisé à cette commande', ResponseCodes.FORBIDDEN, 403);
      }

      // Si paiement à la livraison, retourner le statut actuel
      if (order.data.payment_method === 'cash_on_delivery') {
        return res.json(
          successResponse({
            status: order.data.payment_status,
            payment_method: 'cash_on_delivery',
          })
        );
      }

      // Pour les paiements PayDunya, vérifier le statut
      if (order.data.payment_reference) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const statusResult = await this.payTechService.checkPaymentStatus(
          order.data.payment_reference
        );

        // Mettre à jour le statut si nécessaire
        if (
          statusResult.success &&
          statusResult.response?.invoice?.status !== order.data.payment_status
        ) {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          let newStatus = 'failed';
          if (statusResult.response.invoice.status === 'completed') {
            newStatus = 'completed';
          } else if (statusResult.response.invoice.status === 'pending') {
            newStatus = 'processing';
          } else if (statusResult.response.invoice.status === 'cancelled') {
            newStatus = 'cancelled';
          }

          await this.orderService.updatePaymentStatus(orderId, newStatus);
        }

        res.json(
          successResponse({
            status: statusResult.response?.invoice?.status || order.data.payment_status,
            payment_method: order.data.payment_method,
            details: statusResult.response,
          })
        );
      } else {
        res.json(
          successResponse({
            status: order.data.payment_status,
            payment_method: order.data.payment_method,
          })
        );
      }
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError(error: any, res: Response) {
    if (error instanceof AppError) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const statusCode = error.statusCode || 500;
      const response: any = {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      };

      if (error.errors) {
        response.error.details = error.errors;
      }

      res.status(statusCode).json(response);
    } else {
      console.error('Erreur non gérée:', error);
      res.status(500).json({
        success: false,
        error: {
          code: ResponseCodes.INTERNAL_SERVER_ERROR,
          message: "Une erreur inattendue s'est produite",
        },
      });
    }
  }
}
