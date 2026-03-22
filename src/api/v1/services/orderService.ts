// @ts-ignore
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
import { DELIVERY_PRICING, DEFAULT_DELIVERY_FEE, ORDER_CONFIG } from '../../../core/config/constants';

export interface CreateOrderData {
  user_id: string;
  payment_method?: string;
  delivery_option?: boolean;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_address?: string;
  delivery_notes?: string;
  promo_code?: string;
  cart_items: Array<{
    product_id: number;
    product_name: string;
    quantity: number;
    price: any;
    total: any;
    variant_color?: string;
    variant_size?: string;
    variant_weight?: string;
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

  // Tarification des livraisons par zone - maintenant importée depuis constants
  private readonly DELIVERY_PRICING = DELIVERY_PRICING;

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
    if (!address) return DEFAULT_DELIVERY_FEE; // Prix par défaut

    const normalizedAddress = address.toLowerCase().trim();

    // Chercher une correspondance dans les zones
    for (const [zone, price] of Object.entries(this.DELIVERY_PRICING)) {
      if (normalizedAddress.includes(zone)) {
        return price;
      }
    }

    // Si aucune zone trouvée, prix par défaut
    return DEFAULT_DELIVERY_FEE;
  }

  async getOrders(filters: OrderFilters = {}, page = 1, limit = 20) {
    // Validation des paramètres
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

     
    const result = await this.orderRepository.findAll(filters, page, limit);

    return paginatedResponse(result.orders, result.pagination, {});
  }

  async getOrderById(id: string) {
     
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
     
    const stats = await this.orderRepository.getStats(dateFrom, dateTo);

    return successResponse(stats, {
      orders: { href: '/api/v1/orders' },
    });
  }

  async createOrder(data: CreateOrderData) {
    // 🚨 SÉCURITÉ: Vérifier les prix depuis la base de données
    const productMap = await this.verifyProductPrices(data.cart_items);

    // Extraire les items de commande
    const { orderItems, subtotal } = this.buildOrderItems(data.cart_items, productMap);

    // Calculer les frais de livraison
    const deliveryFee = this.calculateOrderDeliveryFee(data);

    // Appliquer le code promo si fourni
    const { finalTotal, discountAmount, appliedPromoCode } = await this.applyPromoCodeIfProvided(
      data.promo_code,
      subtotal,
      deliveryFee
    );

    // Créer la commande
    const order = await this.orderRepository.create({
      user_id: data.user_id,
      total: finalTotal,
      payment_method: data.payment_method || 'cash_on_delivery',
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
    console.log('[OrderService] Sending order notification for order:', order?.id);
    if (order) {
      this.sendOrderNotification(order);
    }

    return successResponse(order, generateOrderLinks(order));
  }

  /**
   * Construit les items de commande à partir du panier
   */
  private buildOrderItems(
    cartItems: CreateOrderData['cart_items'],
    productMap: Map<number, any>
  ): { orderItems: any[]; subtotal: number } {
    let subtotal = 0;
    const orderItems = [];

    for (const item of cartItems) {
      const product = productMap.get(item.product_id)!;
      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product_id: item.product_id,
        product_name: product.name,
        quantity: item.quantity,
        price: new Decimal(product.price),
        total: new Decimal(itemTotal),
        variant_color: item.variant_color || null,
        variant_size: item.variant_size || null,
        variant_weight: item.variant_weight || null,
      });
    }

    return { orderItems, subtotal };
  }

  /**
   * Calcule les frais de livraison pour la commande
   */
  private calculateOrderDeliveryFee(data: CreateOrderData): Decimal {
    if (!data.delivery_option) {
      return new Decimal(0);
    }
    return new Decimal(this.calculateDeliveryPrice(data.delivery_address || ''));
  }

  /**
   * Applique un code promo si fourni
   */
  private async applyPromoCodeIfProvided(
    promoCode: string | undefined,
    subtotal: number,
    deliveryFee: Decimal
  ): Promise<{ finalTotal: Decimal; discountAmount: Decimal; appliedPromoCode: any }> {
    const baseTotal = new Decimal(subtotal).add(deliveryFee);
    let finalTotal = baseTotal;
    let discountAmount = new Decimal(0);
    let appliedPromoCode = null;

    if (promoCode) {
      try {
        const promoResult = await this.promoCodeService.applyPromoCode(promoCode, Number(baseTotal));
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

    return { finalTotal, discountAmount, appliedPromoCode };
  }

  /**
   * Envoie une notification pour nouvelle commande
   */
  private sendOrderNotification(order: any): void {
    try {
      NotificationService.notifyNewOrder(
        order.id,
        order.user?.full_name || 'Client',
        Number(order.total)
      );
    } catch (error) {
      console.error("Erreur lors de l'envoi de la notification:", error);
    }
  }

  async updateOrderStatus(id: string, status: string) {
    // Vérifier que la commande existe
     
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

     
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
     
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

    // Si le paiement est confirmé, automatiquement confirmer la commande
    if (paymentStatus === 'completed' && existingOrder.status === 'pending') {
      // Automatically set order status to 'processing' when payment is completed
      await this.orderRepository.update(id, { status: 'processing' });
      console.log(`[OrderService] Auto-updating order ${id} status to 'processing' due to payment completion`);
    }

     
    const updatedOrder = await this.orderRepository.updatePaymentStatus(
      id,
      paymentStatus,
      paymentReference,
      transactionId
    );

    // Décrémenter le stock si le paiement est confirmé
    if (paymentStatus === 'completed') {
      await this.decrementStock(id);
      
      // 📢 Envoyer notification de paiement réussi aux admins
      console.log('[OrderService] Sending payment notification for order:', id);
      NotificationService.notifyPaymentSuccess(
        id,
        Number(existingOrder.total),
        existingOrder.payment_method || 'unknown'
      );
      
      // TODO: Envoyer email/SMS au client pour confirmer la validation
      // Pour l'instant, on log simplement
      console.log(`[OrderService] Notification client: Votre commande ${id} a été validée!`);
    }

    return successResponse(updatedOrder, generateOrderLinks(updatedOrder));
  }

  /**
   * Décrémente le stock des produits après confirmation du paiement
   */
  private async decrementStock(orderId: string): Promise<void> {
    try {
      // Récupérer les articles de la commande
      const orderItems = await prisma.orderItem.findMany({
        where: { order_id: orderId },
        select: { product_id: true, quantity: true, product_name: true },
      });

      // Stocker les produits qui deviennent en rupture de stock
      const outOfStockProducts: string[] = [];

      // Vérifier le stock avant décrémentation
      for (const item of orderItems) {
        const product = await prisma.product.findUnique({
          where: { id: item.product_id },
          select: { stock: true, name: true },
        });
        
        if (product && product.stock <= item.quantity) {
          outOfStockProducts.push(product.name);
        }
      }

      // Utiliser une transaction pour décrémenter le stock atomiquement
      await prisma.$transaction(
        orderItems.map((item) =>
          prisma.product.update({
            where: { id: item.product_id },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          })
        )
      );

      // Envoyer une notification si un produit est en rupture de stock
      if (outOfStockProducts.length > 0) {
        const productList = outOfStockProducts.join(', ');
        NotificationService.notifyStockAlert(
          `Rupture de stock: ${productList}`,
          outOfStockProducts.map(name => ({ name }))
        );
        console.log(`⚠️ Alerte stock: ${productList}`);
      }

      console.log(`Stock décrémenté pour la commande ${orderId}`);
    } catch (error) {
      console.error('Erreur lors de la décrémentation du stock:', error);
      // Ne pas bloquer la mise à jour du statut si le stock échoue
      throw error;
    }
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
     
    const existingOrder = await this.orderRepository.findById(id);
    if (!existingOrder) {
      throw new AppError("La commande demandée n'existe pas", ResponseCodes.ORDER_NOT_FOUND, 404);
    }

     
    const updatedOrder = await this.orderRepository.update(id, deliveryData);

    return successResponse(updatedOrder, generateOrderLinks(updatedOrder));
  }

  async deleteOrder(id: string) {
     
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
     
    operation: (_order: any, _id: string) => Promise<void>
  ) {
    const results: OrderBulkOperationResult['results'] = [];
     
    let successCount = 0;

    for (const id of orderIds) {
      try {
         
        const order = await this.orderRepository.findById(id);
        if (!order) {
          results.push({ order_id: id, success: false, error: 'Commande non trouvée' });
          continue;
        }

        await operation(order, id);
        results.push({ order_id: id, success: true });
        successCount++;
      } catch (error: any) {
         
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
