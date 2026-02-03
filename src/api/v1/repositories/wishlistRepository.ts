import { prisma } from '../../../core/prisma/client';

export interface WishlistFilters {
  user_id?: string;
}

export interface WishlistStats {
  total_items: number;
  user_count: number;
}

export class WishlistRepository {
  private prisma = prisma;

  async create(data: { user_id: string; product_id: number }) {
    return await this.prisma.wishlist.create({
      data,
      include: {
        product: {
          include: {
            category: true,
            product_images: true,
          },
        },
      },
    });
  }

  async findByUserAndProduct(userId: string, productId: number) {
    return await this.prisma.wishlist.findUnique({
      where: {
        user_id_product_id: {
          user_id: userId,
          product_id: productId,
        },
      },
      include: {
        product: {
          include: {
            category: true,
            product_images: true,
          },
        },
      },
    });
  }

  async findByUser(userId: string, page = 1, limit = 20) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.wishlist.findMany({
        where: { user_id: userId },
        include: {
          product: {
            include: {
              category: true,
              product_images: true,
              _count: {
                select: { productReviews: true },
              },
            },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.wishlist.count({
        where: { user_id: userId },
      }),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const totalPages = Math.ceil(total / limit);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_prev: page > 1,
      },
    };
  }

  async delete(userId: string, productId: number) {
    return await this.prisma.wishlist.delete({
      where: {
        user_id_product_id: {
          user_id: userId,
          product_id: productId,
        },
      },
    });
  }

  async getStats(): Promise<WishlistStats> {
    const [totalItems, userCount] = await Promise.all([
      this.prisma.wishlist.count(),
      this.prisma.wishlist
        .groupBy({
          by: ['user_id'],
          _count: true,
        })
        .then((groups: any[]) => groups.length),
    ]);

    return {
      total_items: totalItems,
      user_count: userCount,
    };
  }
}
