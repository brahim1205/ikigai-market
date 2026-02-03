import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../../core/prisma/client';
import { OrderRepository, OrderFilters } from '../repositories/orderRepository';
import { PromoCodeService } from './promoCodeService';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  successResponse,
  paginatedResponse,
  generateOrderLinks,
} from '../../../core/utils/responseFormatter';
import { ordersCreatedTotal } from '../../../core/services/metricsService';
import { NotificationService } from './notificationService';

export interface CreateOrderData {
  user_id: string;
  payment_method: string;
  delivery_option: boolean;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_address?: string;
  delivery_notes?: string;
  promo_code?: string;
  cart_items: Array<{
    product_id: number;
    quantity: number;
  }>;
}

export interface OrderBulkOperationResult {
  success_count: number;
  error_count: number;
  results: Array<{
    order_id: string;
    success: boolean;
    error?: string;
  }>;
}

export class OrderService {
  private orderRepository = new OrderRepository();
  private promoCodeService = new PromoCodeService();

  // Tarification des livraisons par zone
  private readonly DELIVERY_PRICING: Record<string, number> = {
    guediawaye: 1000,
    parcelle: 1500,
    pikine: 1500,
    apixe: 1500,
    'keur massar': 2000,
    'sacré cœur': 2000,
    mariste: 2500,
    diamaguene: 2500,
    'petit mbao': 2500,
    'sicap mbao': 3000,
    'centre ville': 3000,
    rufisque: 3000,
    diamniadio: 3500,
  };

  /**
   * Vérifie les prix des produits depuis la base de données
   * PROTECTION CONTRE LA MANIPULATION DES PRIX
   */
  private async verifyProductPrices(
    cartItems: CreateOrderData['cart_items']
  ): Promise<Map<number, { name: string; price: number; stock: number }>> {
    const productIds = cartItems.map((item) => item.product_id);

    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, price: true, stock: true, is_active: true },
    });

    const productMap = new Map<number, { name: string; price: number; stock: number }>();

    for (const product of products) {
      if (!product.is_active) {
        throw new AppError(
          `Le produit "${product.name}" n'est plus disponible`,
          ResponseCodes.VALIDATION_ERROR,
          400
        );
      }
      productMap.set(product.id, {
        name: product.name,
        price: Number(product.price),
        stock: product.stock,
      });
    }

    // Vérifier que tous les produits existent
    for (const item of cartItems) {
      if (!productMap.has(item.product_id)) {
        throw new AppError(
          `Produit ID ${item.product_id} introuvable`,
          ResponseCodes.NOT_FOUND,
          404
        );
      }
      if (productMap.get(item.product_id)!.stock < item.quantity) {
        throw new AppError(
          `Stock insuffisant pour "${productMap.get(item.product_id)!.name}"`,
          ResponseCodes.VALIDATION_ERROR,
          400
        );
      }
    }

    return productMap;
  }

  /**
   * Calcule le prix de livraison basé sur l'adresse
   */
  private calculateDeliveryPrice(address: string): number {
    if (!address) return 3000; // Prix par défaut

    const normalizedAddress = address.toLowerCase().trim();

    // Chercher une correspondance dans les zones
    for (const [zone, price] of Object.entries(this.DELIVERY_PRICING)) {
      if (normalizedAddress.includes(zone)) {
        return price;
      }
    }

    // Si aucune zone trouvée, prix par défaut
    return 3000;
  }

  async getOrders(filters: OrderFilters = {}, page = 1, limit = 20) {
    // Validation des paramètres
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const result = await this.orderRepository.findAll(filters, page, limit);

    return paginatedResponse(result.orders, result.pagination, {});
  }

  async getOrderById(id: string) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const order = await this.orderRepository.findById(id);

    if (!order) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    return successResponse(order, generateOrderLinks(order));
  }

  async getUserOrders(userId: string, page = 1, limit = 20) {
    return this.getOrders({ user_id: userId }, page, limit);
  }

  async getOrderStats(dateFrom?: Date, dateTo?: Date) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const stats = await this.orderRepository.getStats(dateFrom, dateTo);

    return successResponse(stats, {
      orders: { href: '/api/v1/orders' },
    });
  }

  async createOrder(data: CreateOrderData) {
    // 🚨 SÉCURITÉ: Vérifier les prix depuis la base de données
    const productMap = await this.verifyProductPrices(data.cart_items);

    // Calculer le total avec les prix vérifiés
    let subtotal = 0;
    const orderItems = [];

    for (const item of data.cart_items) {
      const product = productMap.get(item.product_id)!;
      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product_id: item.product_id,
        product_name: product.name,
        quantity: item.quantity,
        price: new Decimal(product.price),
        total: new Decimal(itemTotal),
      });
    }

    // Calculer les frais de livraison
    const deliveryFee = data.delivery_option
      ? new Decimal(this.calculateDeliveryPrice(data.delivery_address || ''))
      : new Decimal(0);

    const baseTotal = new Decimal(subtotal).add(deliveryFee);

    let finalTotal = baseTotal;
    let discountAmount = new Decimal(0);
    let appliedPromoCode = null;

    // Appliquer le code promo si fourni
    if (data.promo_code) {
      try {
        const promoResult = await this.promoCodeService.applyPromoCode(
          data.promo_code,
          Number(baseTotal)
        );

        discountAmount = new Decimal(promoResult.discount_amount);
        finalTotal = baseTotal.sub(discountAmount);
        appliedPromoCode = promoResult.promo_code;

        if (Number(finalTotal) < 0) {
          finalTotal = new Decimal(0);
        }
      } catch (error) {
        console.warn('Code promo invalide:', error);
      }
    }

    // Créer la commande
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const order = await this.orderRepository.create({
      user_id: data.user_id,
      total: finalTotal,
      payment_method: data.payment_method,
      delivery_fee: deliveryFee,
      delivery_latitude: data.delivery_option ? data.delivery_latitude : undefined,
      delivery_longitude: data.delivery_option ? data.delivery_longitude : undefined,
      delivery_address: data.delivery_address,
      delivery_notes: data.delivery_notes,
      promo_code: appliedPromoCode?.code,
      discount_amount: discountAmount,
      order_items: orderItems,
    });

    // Incrémenter la métrique business
    ordersCreatedTotal.inc();

    // Envoyer une notification aux admins
    try {
      if (order) {
        NotificationService.notifyNewOrder(
          order.id,
          order.user?.full_name || 'Client',
          Number(order.total)
        );
      }
    } catch (error) {
      console.error("Erreur lors de l'envoi de la notification:", error);
    }

    return successResponse(order, generateOrderLinks(order));
  }

  async updateOrderStatus(id: string, status: string) {
    // Vérifier que la commande existe
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const updatedOrder = await this.orderRepository.updateOrderStatus(id, status);

    return successResponse(updatedOrder, generateOrderLinks(updatedOrder));
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: string,
    paymentReference?: string,
    transactionId?: string
  ) {
    // Vérifier que la commande existe
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const updatedOrder = await this.orderRepository.updatePaymentStatus(
      id,
      paymentStatus,
      paymentReference,
      transactionId
    );

    return successResponse(updatedOrder, generateOrderLinks(updatedOrder));
  }

  async updateDeliveryInfo(
    id: string,
    deliveryData: {
      delivery_latitude?: number;
      delivery_longitude?: number;
      delivery_address?: string;
      delivery_notes?: string;
    }
  ) {
    // Vérifier que la commande existe
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const updatedOrder = await this.orderRepository.update(id, deliveryData);

    return successResponse(updatedOrder, generateOrderLinks(updatedOrder));
  }

  async deleteOrder(id: string) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    // Vérifier que la commande peut être supprimée (seulement si pending)
    if (order.status !== 'pending') {
      throw new AppError(
        'Seules les commandes en attente peuvent être supprimées',
        ResponseCodes.ORDER_CANNOT_BE_DELETED,
        400
      );
    }

    await this.orderRepository.delete(id);

    return successResponse(null, undefined, 'Commande supprimée avec succès');
  }

  async bulkUpdateOrderStatus(orderIds: string[], status: string) {
    return this.executeBulkOperation(orderIds, async (order, id) => {
      await this.orderRepository.updateOrderStatus(id, status);
    });
  }

  async bulkDeleteOrders(orderIds: string[]) {
    return this.executeBulkOperation(orderIds, async (order, id) => {
      if (order.status !== 'pending') {
        throw new Error('Seules les commandes en attente peuvent être supprimées');
      }
      await this.orderRepository.delete(id);
    });
  }

  private async executeBulkOperation(
    orderIds: string[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    operation: (_order: any, _id: string) => Promise<void>
  ) {
    const results: OrderBulkOperationResult['results'] = [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let successCount = 0;

    for (const id of orderIds) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const order = await this.orderRepository.findById(id);
        if (!order) {
          results.push({ order_id: id, success: false, error: 'Commande non trouvée' });
          continue;
        }

        await operation(order, id);
        results.push({ order_id: id, success: true });
        successCount++;
      } catch (error: any) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const errorMessage = error.message || "Erreur lors de l'opération";
        results.push({ order_id: id, success: false, error: errorMessage });
      }
    }

    return {
      success: true,
      data: {
        success_count: successCount,
        error_count: orderIds.length - successCount,
        results,
      },
    };
  }
}
