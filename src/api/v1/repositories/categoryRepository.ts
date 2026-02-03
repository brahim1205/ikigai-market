import { Prisma } from '@prisma/client';
import { prisma } from '../../../core/prisma/client';

export interface CategoryFilters {
  search?: string;
  parent_id?: number;
  is_active?: boolean;
  include_deleted?: boolean;
}

export interface CategoryStats {
  total_categories: number;
  active_categories: number;
  total_products: number;
  average_products_per_category: number;
}

export class CategoryRepository {
  private prisma = prisma;

  async findAll(filters: CategoryFilters = {}, page = 1, limit = 20) {
    const { search, parent_id, is_active, include_deleted = false } = filters;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const skip = (page - 1) * limit;

    const where: Prisma.CategoryWhereInput = {};

    // Exclure les éléments supprimés par défaut
    if (!include_deleted) {
      where.deleted_at = null;
    }

    // Filtres
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (parent_id !== undefined) {
      where.parent_id = parent_id;
    }

    if (is_active !== undefined) {
      where.is_active = is_active;
    }

    const [categories, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        include: {
          _count: {
            select: { products: true },
          },
        },
        orderBy: [{ display_order: 'asc' }, { created_at: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.category.count({ where }),
    ]);

    return {
      categories: categories.map((cat) => ({
        ...cat,
        product_count: cat._count.products,
      })),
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

  async findById(id: number, includeDeleted = false) {
    const where: Prisma.CategoryWhereInput = { id };

    if (!includeDeleted) {
      where.deleted_at = null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const category = await this.prisma.category.findFirst({
      where,
      include: {
        _count: {
          select: { products: true },
        },
        parent: true,
        children: {
          where: { deleted_at: null },
          select: { id: true, name: true, slug: true },
        },
      },
    });

    if (!category) return null;

    return {
      ...category,
      product_count: category._count.products,
    };
  }

  async findBySlug(slug: string, includeDeleted = false) {
    const where: Prisma.CategoryWhereInput = { slug };

    if (!includeDeleted) {
      where.deleted_at = null;
    }

    return this.prisma.category.findFirst({ where });
  }

  async create(data: {
    name: string;
    slug: string;
    description?: string;
    icon: string;
    color: string;
    image?: string;
    parent_id?: number;
    display_order: number;
    is_active: boolean;
  }) {
    console.log('Repository create avec données:', data);
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.prisma.category.create({ data });
      console.log('Repository create succès:', result);
      return result;
    } catch (error) {
      console.error('Erreur dans repository create:', error);
      throw error;
    }
  }

  async update(
    id: number,
    data: Partial<{
      name: string;
      slug: string;
      description: string;
      icon: string;
      color: string;
      image: string;
      parent_id: number;
      display_order: number;
      is_active: boolean;
    }>
  ) {
    return this.prisma.category.update({
      where: { id },
      data: { ...data, updated_at: new Date() },
    });
  }

  async softDelete(id: number) {
    return this.prisma.category.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async restore(id: number) {
    return this.prisma.category.update({
      where: { id },
      data: { deleted_at: null, updated_at: new Date() },
    });
  }

  async permanentlyDelete(id: number) {
    // Vérifier qu'aucun produit n'est associé
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const productCount = await this.prisma.product.count({
      where: { category_id: id },
    });

    if (productCount > 0) {
      throw new Error('CATEGORY_HAS_PRODUCTS');
    }

    return this.prisma.category.delete({
      where: { id },
    });
  }

  async toggleActive(id: number, isActive: boolean) {
    return this.prisma.category.update({
      where: { id },
      data: { is_active: isActive, updated_at: new Date() },
    });
  }

  async bulkActivate(ids: number[]) {
    return this.prisma.category.updateMany({
      where: { id: { in: ids } },
      data: { is_active: true, updated_at: new Date() },
    });
  }

  async bulkDeactivate(ids: number[]) {
    return this.prisma.category.updateMany({
      where: { id: { in: ids } },
      data: { is_active: false, updated_at: new Date() },
    });
  }

  async bulkSoftDelete(ids: number[]) {
    return this.prisma.category.updateMany({
      where: { id: { in: ids } },
      data: { deleted_at: new Date() },
    });
  }

  async bulkRestore(ids: number[]) {
    return this.prisma.category.updateMany({
      where: { id: { in: ids } },
      data: { deleted_at: null, updated_at: new Date() },
    });
  }

  async getStats(): Promise<CategoryStats> {
    const [totalCategories, activeCategories, totalProducts] = await Promise.all([
      this.prisma.category.count({ where: { deleted_at: null } }),
      this.prisma.category.count({ where: { deleted_at: null, is_active: true } }),
      this.prisma.product.count(),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const averageProductsPerCategory =
      totalCategories > 0 ? Math.round((totalProducts / totalCategories) * 100) / 100 : 0;

    return {
      total_categories: totalCategories,
      active_categories: activeCategories,
      total_products: totalProducts,
      average_products_per_category: averageProductsPerCategory,
    };
  }

  async exists(id: number, includeDeleted = false): Promise<boolean> {
    const where: Prisma.CategoryWhereInput = { id };

    if (!includeDeleted) {
      where.deleted_at = null;
    }

    console.log('exists where:', where);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const count = await this.prisma.category.count({ where });
    console.log('exists count:', count);
    return count > 0;
  }

  async isSlugUnique(slug: string, excludeId?: number): Promise<boolean> {
    const where: Prisma.CategoryWhereInput = { slug, deleted_at: null };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    console.log('isSlugUnique where:', where);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const count = await this.prisma.category.count({ where });
    console.log('isSlugUnique count:', count);
    return count === 0;
  }

  async hasProducts(id: number): Promise<boolean> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const count = await this.prisma.product.count({
      where: { category_id: id },
    });
    return count > 0;
  }

  async checkCircularReference(categoryId: number, parentId: number): Promise<boolean> {
    // Vérifier si parentId n'est pas un descendant de categoryId
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const descendants = await this.getAllDescendantIds(categoryId);
    return descendants.includes(parentId);
  }

  private async getAllDescendantIds(categoryId: number): Promise<number[]> {
    const descendants: number[] = [];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const findDescendants = async (parentId: number) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const children = await this.prisma.category.findMany({
        where: { parent_id: parentId, deleted_at: null },
        select: { id: true },
      });

      for (const child of children) {
        descendants.push(child.id);
        await findDescendants(child.id);
      }
    };

    await findDescendants(categoryId);
    return descendants;
  }
}
