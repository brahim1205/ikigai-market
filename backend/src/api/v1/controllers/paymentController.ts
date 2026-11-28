import { Request, Response } from 'express';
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
       
      const userId = (req as any).user.id;

      if (!order_id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // Récupérer la commande
       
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

      // Vérifier que PayTech est configuré
      // Hors production, le service simule le paiement (développement local)
      if (config.nodeEnv === 'production' && !this.payTechService.isConfigured()) {
        throw new AppError(
          "Service de paiement non configuré. Contactez l'administrateur.",
          ResponseCodes.PAYMENT_FAILED,
          503
        );
      }

      // Paiements PayTech (Orange Money, Wave)
       
      const paymentData = {
        amount: Number(order.data.total),
        currency: 'XOF', // Franc CFA
        description: `Commande #${order.data.id} - Ikigai Market`,
        callback_url: `${config.apiPublicUrl}/api/v1/payments/callback`,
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
       
      const paymentResult = await this.payTechService.initializePayment(paymentData);

      if (paymentResult.success && paymentResult.token) {
        // Mettre à jour le statut de paiement en processing
        await this.orderService.updatePaymentStatus(
          order_id,
          'processing',
          paymentResult.token,
          paymentResult.token
        );

        // URL renvoyée par PayTech (redirect_url) ou par la simulation locale
        const paymentUrl =
          paymentResult.payment_url ?? this.payTechService.getOrangeMoneyUrl(paymentResult.token);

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

  // POST /api/v1/payments/callback  (IPN PayTech, application/x-www-form-urlencoded)
  handleCallback = async (req: Request, res: Response) => {
    let ipn: ReturnType<PayTechService['processCallback']>;
    try {
      ipn = this.payTechService.processCallback(req.body);
    } catch (error) {
      console.warn(`🔒 IPN PayTech rejeté depuis ${req.ip}:`, (error as Error).message);
      res.status(error instanceof AppError ? error.statusCode : 400).json({ success: false });
      return;
    }

    try {
      console.log(`IPN PayTech: ${ipn.status} token=${ipn.token} order=${ipn.orderId ?? '?'}`);

      if (!ipn.orderId) {
        console.error('IPN PayTech sans order_id dans custom_field');
        res.json({ success: true });
        return;
      }

      const order = await this.orderService.getOrderById(ipn.orderId);

      // Le token doit être celui émis pour cette commande à l'initialisation
      if (order.data.payment_reference && order.data.payment_reference !== ipn.token) {
        console.error(`IPN PayTech: token ne correspondant pas à la commande ${ipn.orderId}`);
        res.json({ success: true });
        return;
      }

      // Le montant payé doit correspondre au total de la commande
      if (ipn.status === 'completed') {
        const expected = Number(order.data.total);
        if (ipn.amount === undefined || Math.abs(ipn.amount - expected) > 1) {
          console.error(
            `IPN PayTech: montant incohérent pour ${ipn.orderId} (reçu ${ipn.amount}, attendu ${expected})`
          );
          res.json({ success: true });
          return;
        }
      }

      // Idempotent : un callback rejoué ne redécrémente pas le stock
      await this.orderService.updatePaymentStatus(
        ipn.orderId,
        ipn.status,
        ipn.token,
        ipn.refCommand ?? ipn.token
      );

      res.json({ success: true });
    } catch (error) {
      console.error('Erreur callback PayTech:', error);
      res.status(500).json({ success: false, error: 'Erreur interne' });
    }
  };

  // GET /api/v1/payments/status/:orderId
  checkPaymentStatus = async (req: Request, res: Response) => {
    try {
      const { orderId } = req.params;
      const userId = (req as any).user.id;

      if (!orderId) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      const order = await this.orderService.getOrderById(orderId);

      if (order.data.user.id !== userId) {
        throw new AppError('Accès non autorisé à cette commande', ResponseCodes.FORBIDDEN, 403);
      }

      // Le statut fait foi en base : il est mis à jour par l'IPN PayTech authentifié.
      // On interroge PayTech uniquement à titre informatif, sans écraser le statut.
      let details: unknown;
      if (
        order.data.payment_method !== 'cash_on_delivery' &&
        order.data.payment_reference &&
        order.data.payment_status !== 'completed'
      ) {
        try {
          details = (await this.payTechService.checkPaymentStatus(order.data.payment_reference))
            .response;
        } catch {
          details = undefined;
        }
      }

      res.json(
        successResponse({
          status: order.data.payment_status,
          payment_method: order.data.payment_method,
          ...(details !== undefined && { details }),
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError(error: any, res: Response) {
    if (error instanceof AppError) {
       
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
