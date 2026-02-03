import { Prisma } from '@prisma/client';
import { prisma } from '../../../core/prisma/client';

export interface PromoCodeFilters {
  search?: string;
  is_active?: boolean;
  discount_type?: string;
  valid_from?: Date;
  valid_until?: Date;
}

export class PromoCodeRepository {
  private prisma = prisma;

  async findAll(filters: PromoCodeFilters = {}, page = 1, limit = 20) {
    const { search, is_active, discount_type, valid_from, valid_until } = filters;
    const skip = (page - 1) * limit;

    const where: Prisma.PromoCodeWhereInput = {};

    // Filtres
    if (search) {
      where.code = { contains: search, mode: 'insensitive' };
    }

    if (is_active !== undefined) {
      where.is_active = is_active;
    }

    if (discount_type) {
      where.discount_type = discount_type as any;
    }

    if (valid_from || valid_until) {
      where.valid_from = {};
      where.valid_until = {};

      if (valid_from) {
        where.valid_from.gte = valid_from;
      }
      if (valid_until) {
        where.valid_until.lte = valid_until;
      }
    }

    const [promoCodes, total] = await Promise.all([
      this.prisma.promoCode.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.promoCode.count({ where }),
    ]);

    return {
      promo_codes: promoCodes,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
        has_next: page * limit < total,
        has_prev: page > 1,
      },
    };
  }

  async findById(id: number) {
    return this.prisma.promoCode.findUnique({
      where: { id },
    });
  }

  async findByCode(code: string) {
    return this.prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async create(data: {
    code: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    minimum_amount?: number;
    maximum_discount?: number;
    usage_limit?: number;
    valid_from: Date;
    valid_until: Date;
    is_active?: boolean;
  }) {
    return this.prisma.promoCode.create({
      data: {
        ...data,
        code: data.code.toUpperCase(),
      },
    });
  }

  async update(
    id: number,
    data: Partial<{
      code: string;
      discount_type: 'percentage' | 'fixed';
      discount_value: number;
      minimum_amount: number;
      maximum_discount: number;
      usage_limit: number;
      valid_from: Date;
      valid_until: Date;
      is_active: boolean;
    }>
  ) {
    const updateData: any = { ...data };
    if (data.code) {
      updateData.code = data.code.toUpperCase();
    }

    return this.prisma.promoCode.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(id: number) {
    return this.prisma.promoCode.delete({
      where: { id },
    });
  }

  async incrementUsage(code: string) {
    return this.prisma.promoCode.update({
      where: { code: code.toUpperCase() },
      data: {
        used_count: {
          increment: 1,
        },
      },
    });
  }

  async isCodeUnique(code: string, excludeId?: number): Promise<boolean> {
    const where: Prisma.PromoCodeWhereInput = {
      code: code.toUpperCase(),
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const count = await this.prisma.promoCode.count({ where });
    return count === 0;
  }

  async getValidCode(code: string, orderAmount: number) {
    const now = new Date();

    const promoCode = await this.prisma.promoCode.findFirst({
      where: {
        code: code.toUpperCase(),
        is_active: true,
        valid_from: { lte: now },
        valid_until: { gte: now },
        AND: [
          {
            OR: [
              { usage_limit: null },
              { used_count: { lt: 10 } }, // Utiliser une valeur fixe ou null pour éviter l'erreur
            ],
          },
          {
            OR: [{ minimum_amount: null }, { minimum_amount: { lte: orderAmount } }],
          },
        ],
      },
    });

    // Vérifier manuellement la limite d'utilisation si elle existe
    if (
      promoCode &&
      promoCode.usage_limit !== null &&
      promoCode.used_count >= promoCode.usage_limit
    ) {
      return null;
    }

    return promoCode;
  }

  async getStats() {
    const [totalCodes, activeCodes, usedCodes] = await Promise.all([
      this.prisma.promoCode.count(),
      this.prisma.promoCode.count({ where: { is_active: true } }),
      this.prisma.promoCode.aggregate({
        _sum: { used_count: true },
      }),
    ]);

    return {
      total_codes: totalCodes,
      active_codes: activeCodes,
      total_usage: usedCodes._sum.used_count || 0,
    };
  }
}
