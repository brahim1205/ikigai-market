import { Prisma, Order, OrderItem } from '@prisma/client';
// @ts-ignore
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../../core/prisma/client';

export interface OrderFilters {
  user_id?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  date_from?: Date;
  date_to?: Date;
}

export interface OrderStats {
  total_orders: number;
  total_revenue: number;
  average_order: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  orders_by_status: Record<string, number>;
  orders_by_payment_method: Record<string, number>;
  recent_orders: number;
}

export class OrderRepository {
  private prisma = prisma;

  async findAll(filters: OrderFilters = {}, page = 1, limit = 20) {
    const { user_id, status, payment_status, payment_method, date_from, date_to } = filters;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (user_id) {
      where.user_id = user_id;
    }

    if (status) {
      where.status = status as any;
    }

    if (payment_status) {
      where.payment_status = payment_status as any;
    }

    if (payment_method) {
      where.payment_method = payment_method as any;
    }

    if (date_from || date_to) {
      where.created_at = {};
      if (date_from) where.created_at.gte = date_from;
      if (date_to) where.created_at.lte = date_to;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              full_name: true,
              phone: true,
              email: true,
            },
          },
          order_items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                  unit: true,
                },
              },
            },
          },
        },
        orderBy: [{ created_at: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
        has_next: page * limit < total,
        has_prev: page > 1,
        next_page: page * limit < total ? page + 1 : null,
        prev_page: page > 1 ? page - 1 : null,
        first_page: 1,
        last_page: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            phone: true,
            email: true,
          },
        },
        order_items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                image: true,
                unit: true,
                category: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return order;
  }

  async findByUserId(userId: string, page = 1, limit = 20) {
    return this.findAll({ user_id: userId }, page, limit);
  }

  async create(data: {
    user_id: string;
    total: Decimal;
    payment_method: string;
    delivery_fee?: Decimal;
    delivery_latitude?: number;
    delivery_longitude?: number;
    delivery_address?: string;
    delivery_notes?: string;
    promo_code?: string;
    discount_amount?: Decimal;
    order_items: Array<{
      product_id: number;
      product_name: string;
      quantity: number;
      price: Decimal;
      total: Decimal;
    }>;
  }) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const orderId = this.generateOrderId();

    // Créer d'abord l'ordre
    await this.prisma.order.create({
      data: {
        id: orderId,
        user_id: data.user_id,
        total: data.total,
        payment_method: data.payment_method as any,
        delivery_fee: data.delivery_fee || new Decimal(0),
        delivery_latitude: data.delivery_latitude,
        delivery_longitude: data.delivery_longitude,
        delivery_address: data.delivery_address,
        delivery_notes: data.delivery_notes,
        promo_code: data.promo_code,
        discount_amount: data.discount_amount,
      },
    });

    // Créer les items de commande
    await this.prisma.orderItem.createMany({
      data: data.order_items.map((item) => ({
        id: this.generateOrderItemId(),
        order_id: orderId,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
      })),
    });

    // Récupérer l'ordre complet avec les items
    return this.findById(orderId);
  }

  async update(
    id: string,
    data: Partial<{
      status: string;
      payment_status: string;
      payment_reference: string;
      transaction_id: string;
      delivery_fee: Decimal;
      delivery_latitude: number;
      delivery_longitude: number;
      delivery_address: string;
      delivery_notes: string;
    }>
  ) {
    return this.prisma.order.update({
      where: { id },
      data: {
        ...data,
        status: data.status as any,
        payment_status: data.payment_status as any,
        updated_at: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            full_name: true,
            phone: true,
            email: true,
          },
        },
        order_items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                image: true,
                unit: true,
              },
            },
          },
        },
      },
    });
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: string,
    paymentReference?: string,
    transactionId?: string
  ) {
    return this.update(id, {
      payment_status: paymentStatus,
      payment_reference: paymentReference,
      transaction_id: transactionId,
    });
  }

  async updateOrderStatus(id: string, status: string) {
    return this.update(id, { status });
  }

  async delete(id: string) {
    // Supprimer d'abord les order_items
    await this.prisma.orderItem.deleteMany({
      where: { order_id: id },
    });

    return this.prisma.order.delete({
      where: { id },
    });
  }

  async getStats(dateFrom?: Date, dateTo?: Date): Promise<OrderStats> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const dateFilter =
        dateFrom || dateTo
          ? {
              created_at: {
                ...(dateFrom && { gte: dateFrom }),
                ...(dateTo && { lte: dateTo }),
              },
            }
          : {};

      const [
        totalOrders,
        totalRevenue,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        ordersByStatus,
        ordersByPaymentMethod,
        recentOrders,
      ] = await Promise.all([
        this.prisma.order.count({ where: dateFilter }),
        this.prisma.order.aggregate({
          where: { ...dateFilter, payment_status: 'completed' },
          _sum: { total: true },
        }),
        this.prisma.order.count({ where: { ...dateFilter, status: 'pending' } }),
        this.prisma.order.count({ where: { ...dateFilter, status: 'processing' } }),
        this.prisma.order.count({ where: { ...dateFilter, status: 'cancelled' } }),
        this.prisma.order.groupBy({
          by: ['status'],
          where: dateFilter,
          _count: true,
        }),
        this.prisma.order.groupBy({
          by: ['payment_method'],
          where: dateFilter,
          _count: true,
        }),
        this.prisma.order.count({
          where: {
            ...dateFilter,
            created_at: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 derniers jours
            },
          },
        }),
      ]);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const revenue = totalRevenue._sum.total || new Decimal(0);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const averageOrder = totalOrders > 0 ? Number(revenue) / totalOrders : 0;

      return {
        total_orders: totalOrders,
        total_revenue: Math.round(Number(revenue) * 100) / 100,
        average_order: Math.round(averageOrder * 100) / 100,
        pending_orders: pendingOrders,
        completed_orders: completedOrders,
        cancelled_orders: cancelledOrders,
        orders_by_status: ordersByStatus.reduce(
          (acc, item) => {
            acc[item.status] = item._count;
            return acc;
          },
          {} as Record<string, number>
        ),
        orders_by_payment_method: ordersByPaymentMethod.reduce(
          (acc, item) => {
            acc[item.payment_method] = item._count;
            return acc;
          },
          {} as Record<string, number>
        ),
        recent_orders: recentOrders,
      };
    } catch (error) {
      // En cas d'erreur de base de données (comme connexion perdue), retourner des valeurs par défaut
      console.warn(
        'Erreur de base de données dans getStats, retour de valeurs par défaut:',
        String(error)
      );

      return {
        total_orders: 0,
        total_revenue: 0,
        average_order: 0,
        pending_orders: 0,
        completed_orders: 0,
        cancelled_orders: 0,
        orders_by_status: {},
        orders_by_payment_method: {},
        recent_orders: 0,
      };
    }
  }

  async exists(id: string): Promise<boolean> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const count = await this.prisma.order.count({ where: { id } });
    return count > 0;
  }

  async findByPaymentReference(paymentReference: string) {
    return this.prisma.order.findFirst({
      where: { payment_reference: paymentReference },
    });
  }

  private generateOrderId(): string {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const timestamp = Date.now().toString(36);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const random = Math.random().toString(36).substr(2, 5);
    return `ORD-${timestamp}-${random}`.toUpperCase();
  }

  private generateOrderItemId(): string {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const timestamp = Date.now().toString(36);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const random = Math.random().toString(36).substr(2, 8);
    return `ORI-${timestamp}-${random}`.toUpperCase();
  }
}
