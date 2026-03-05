import { Request, Response } from 'express';
import { OrderService, CreateOrderData } from '../services/orderService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  createOrderSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
  orderQuerySchema,
  bulkOrderOperationSchema,
  updateDeliverySchema,
} from '../validators/orderValidators';

export class OrderController {
  private orderService: OrderService;

  constructor() {
    this.orderService = new OrderService();
  }

  // GET /api/v1/orders
  getOrders = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = orderQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const filters = {
        status: queryResult.data.status,
        payment_status: queryResult.data.payment_status,
        payment_method: queryResult.data.payment_method,
        date_from: queryResult.data.date_from ? new Date(queryResult.data.date_from) : undefined,
        date_to: queryResult.data.date_to ? new Date(queryResult.data.date_to) : undefined,
        search: queryResult.data.search,
      };

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.getOrders(
        filters,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/orders/my-orders
  getMyOrders = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const userId = (req as any).user.id; // From auth middleware

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const queryResult = orderQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        throw new AppError('Paramètres de requête invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.getUserOrders(
        userId,
        queryResult.data.page,
        queryResult.data.limit
      );

      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/orders/stats
  getOrderStats = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const dateFrom = req.query.date_from ? new Date(req.query.date_from as string) : undefined;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const dateTo = req.query.date_to ? new Date(req.query.date_to as string) : undefined;

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.getOrderStats(dateFrom, dateTo);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/orders/:id
  getOrderById = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = req.params.id;
      if (!id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // Get user from auth middleware
      const user = (req as any).user;
      const userId = user?.id;
      const userRole = user?.role;

      // Get the order first
      const order = await this.orderService.getOrderById(id);

      // If user is not admin, verify they own the order
      if (userRole !== 'admin' && order.data?.user_id !== userId) {
        throw new AppError(
          'Vous n\'êtes pas autorisé à voir cette commande',
          ResponseCodes.FORBIDDEN,
          403
        );
      }

      res.json(order);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/orders
  createOrder = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const userId = (req as any).user.id; // From auth middleware

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = createOrderSchema.safeParse(req.body);

      if (!validationResult.success) {
        console.error('Order validation errors:', JSON.stringify(validationResult.error.issues, null, 2));
        console.error('Request body:', JSON.stringify(req.body, null, 2));
        const errors: Record<string, string[]> = {};
        validationResult.error.issues.forEach((err) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const field = err.path.join('.');
          if (!errors[field]) errors[field] = [];
          errors[field].push(err.message);
        });

        throw new AppError(
          'Les données fournies sont invalides',
          ResponseCodes.VALIDATION_ERROR,
          400,
          true,
          errors
        );
      }

      // Get cart items from request body or from user's cart
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const cartItems = req.body.cart_items || [];

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const promoCode = req.body.promo_code || null;

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const orderData = {
        user_id: userId,
        payment_method: validationResult.data.payment_method,
        delivery_option: validationResult.data.delivery_option,
        delivery_address: validationResult.data.delivery_address || '',
        delivery_notes: validationResult.data.delivery_notes || '',
        promo_code: promoCode,
        cart_items: cartItems,
      } as CreateOrderData;

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.createOrder(orderData);
      res.status(201).json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/orders/:id/status
  updateOrderStatus = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = req.params.id;
      if (!id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = updateOrderStatusSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError(
          'Données invalides pour la mise à jour du statut',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.updateOrderStatus(id, validationResult.data.status);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/orders/:id/payment-status
  updatePaymentStatus = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = req.params.id;
      if (!id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = updatePaymentStatusSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError(
          'Données invalides pour la mise à jour du paiement',
          ResponseCodes.BAD_REQUEST,
          400
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.updatePaymentStatus(
        id,
        validationResult.data.payment_status,
        validationResult.data.payment_reference,
        validationResult.data.transaction_id
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PATCH /api/v1/orders/:id/delivery
  updateDeliveryInfo = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = req.params.id;
      if (!id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = updateDeliverySchema.safeParse(req.body);

      if (!validationResult.success) {
        const errors: Record<string, string[]> = {};
        validationResult.error.issues.forEach((err) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const field = err.path.join('.');
          if (!errors[field]) errors[field] = [];
          errors[field].push(err.message);
        });

        throw new AppError(
          'Les données fournies sont invalides',
          ResponseCodes.VALIDATION_ERROR,
          400,
          true,
          errors
        );
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.updateDeliveryInfo(id, validationResult.data);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/orders/:id
  deleteOrder = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const id = req.params.id;
      if (!id) {
        throw new AppError('ID de commande requis', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.deleteOrder(id);
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/orders/bulk/status
  bulkUpdateOrderStatus = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOrderOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de commandes invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const status = req.body.status;
      if (
        !status ||
        !['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)
      ) {
        throw new AppError('Statut de commande invalide', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.bulkUpdateOrderStatus(
        validationResult.data.order_ids,
        status
      );
      res.json(result);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/orders/bulk/delete
  bulkDeleteOrders = async (req: Request, res: Response) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validationResult = bulkOrderOperationSchema.safeParse(req.body);

      if (!validationResult.success) {
        throw new AppError('IDs de commandes invalides', ResponseCodes.BAD_REQUEST, 400);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.orderService.bulkDeleteOrders(validationResult.data.order_ids);
      res.json(result);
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
