import { Prisma } from '@prisma/client';
// @ts-ignore
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../../core/prisma/client';

export interface ProductFilters {
  search?: string;
  category_id?: number;
  is_active?: boolean;
  min_price?: number;
  max_price?: number;
  min_stock?: number;
  max_stock?: number;
}

export interface ProductStats {
  total_products: number;
  active_products: number;
  inactive_products: number;
  out_of_stock: number;
  low_stock: number;
  total_value: number;
  categories_count: number;
  recent_products: number;
}

export class ProductRepository {
  private prisma = prisma;

  async findAll(filters: ProductFilters = {}, page = 1, limit = 20) {
    const { search, category_id, is_active, min_price, max_price, min_stock, max_stock } = filters;

     
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      deleted_at: null, // Exclure les produits supprimés logiquement
    };

    // Filtres
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category_id !== undefined) {
      where.category_id = category_id;
    }

    if (is_active !== undefined) {
      where.is_active = is_active;
    }

    if (min_price !== undefined || max_price !== undefined) {
      where.price = {};
      if (min_price !== undefined) where.price.gte = min_price;
      if (max_price !== undefined) where.price.lte = max_price;
    }

    if (min_stock !== undefined || max_stock !== undefined) {
      where.stock = {};
      if (min_stock !== undefined) where.stock.gte = min_stock;
      if (max_stock !== undefined) where.stock.lte = max_stock;
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          product_images: {
            where: { is_main: true },
            select: {
              id: true,
              filename: true,
              path: true,
              is_main: true,
            },
            take: 1,
          },
        },
        orderBy: [{ created_at: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      products: products.map((product) => ({
        ...product,
        image: product.product_images[0]?.path || product.image,
      })),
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

  async findById(id: number) {
     
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        product_images: {
          select: {
            id: true,
            filename: true,
            original_name: true,
            path: true,
            is_main: true,
            created_at: true,
          },
          orderBy: { is_main: 'desc' },
        },
        variants: {
          where: { is_active: true },
          orderBy: [{ color: 'asc' }, { size: 'asc' }],
        },
      },
    });

    if (!product) return null;

    return {
      ...product,
      images: product.product_images,
    };
  }

  async create(data: {
    name: string;
    description?: string;
    price: Decimal;
    original_price?: Decimal;
    discount?: Decimal;
    image?: string;
    category_id?: number;
    unit: string;
    stock: number;
    is_active: boolean;
    has_variants?: boolean;
    colors?: string | null;
    sizes?: string | null;
    weights?: string | null;
  }) {
    // Préparer les données en supprimant category_id et en utilisant category à la place
    const { category_id, ...rest } = data;
    
    const createData: any = { ...rest };
    
    // Ajouter la relation category si category_id est présent
    if (category_id) {
      createData.category = { connect: { id: category_id } };
    }
    
    return this.prisma.product.create({ data: createData });
  }

  async update(
    id: number,
    data: Partial<{
      name: string;
      description: string;
      price: Decimal;
      original_price: Decimal | null;
      discount: Decimal | null;
      image: string;
      category_id: number;
      unit: string;
      stock: number;
      is_active: boolean;
      is_featured: boolean;
      has_variants: boolean;
      colors: string | null;
      sizes: string | null;
      weights: string | null;
      deleted_at: Date;
    }>
  ) {
    return this.prisma.product.update({
      where: { id },
      data: { ...data, updated_at: new Date() },
    });
  }

  async delete(id: number) {
    // Supprimer d'abord les images associées
    await this.prisma.productImage.deleteMany({
      where: { product_id: id },
    });

    return this.prisma.product.delete({
      where: { id },
    });
  }

  async toggleActive(id: number, isActive: boolean) {
    return this.prisma.product.update({
      where: { id },
      data: { is_active: isActive, updated_at: new Date() },
    });
  }

  async bulkActivate(ids: number[]) {
    return this.prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { is_active: true, updated_at: new Date() },
    });
  }

  async bulkDeactivate(ids: number[]) {
    return this.prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { is_active: false, updated_at: new Date() },
    });
  }

  async bulkChangeCategory(ids: number[], categoryId: number) {
    return this.prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { category_id: categoryId, updated_at: new Date() },
    });
  }

  async bulkUpdateStock(ids: number[], stock: number) {
    return this.prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { stock, updated_at: new Date() },
    });
  }

  async getStats(): Promise<ProductStats> {
    const [totalProducts, activeProducts, outOfStock, lowStock, categoriesCount, recentProducts] =
      await Promise.all([
        this.prisma.product.count(),
        this.prisma.product.count({ where: { is_active: true } }),
        this.prisma.product.count({ where: { stock: 0 } }),
        this.prisma.product.count({ where: { stock: { gt: 0, lte: 10 } } }),
        // Rayons visibles uniquement : les catégories supprimées (soft delete) ne comptent pas
        this.prisma.category.count({ where: { deleted_at: null, is_active: true } }),
        this.prisma.product.count({
          where: {
            created_at: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 derniers jours
            },
          },
        }),
      ]);

    // Calculer la valeur totale
     
    const productsWithValue = await this.prisma.product.findMany({
      select: { price: true, stock: true },
    });

     
    const totalValue = productsWithValue.reduce((sum, product) => {
      return sum + Number(product.price) * product.stock;
    }, 0);

    return {
      total_products: totalProducts,
      active_products: activeProducts,
      inactive_products: totalProducts - activeProducts,
      out_of_stock: outOfStock,
      low_stock: lowStock,
      total_value: Math.round(totalValue * 100) / 100,
      categories_count: categoriesCount,
      recent_products: recentProducts,
    };
  }

  async exists(id: number): Promise<boolean> {
     
    const count = await this.prisma.product.count({ where: { id } });
    return count > 0;
  }

  async hasImages(id: number): Promise<boolean> {
     
    const count = await this.prisma.productImage.count({
      where: { product_id: id },
    });
    return count > 0;
  }

  // Gestion des images
  async addProductImage(
    productId: number,
    imageData: {
      filename: string;
      original_name: string;
      mime_type?: string;
      size?: number;
      path: string;
      is_main: boolean;
    }
  ) {
    // Si c'est l'image principale, désactiver les autres images principales
    if (imageData.is_main) {
      await this.prisma.productImage.updateMany({
        where: { product_id: productId, is_main: true },
        data: { is_main: false },
      });
    }

    const created = await this.prisma.productImage.create({
      data: {
        product_id: productId,
        ...imageData,
      },
    });
    // La boutique affiche products.image : il doit suivre l'image principale
    if (imageData.is_main) {
      await this.prisma.product.update({ where: { id: productId }, data: { image: imageData.path } });
    }
    return created;
  }

  async removeProductImage(productId: number, imageId: number) {
    const removed = await this.prisma.productImage.delete({
      where: {
        id: imageId,
        product_id: productId,
      },
    });

    // Si l'image retirée était la principale, la suivante prend sa place (ou aucune)
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { image: true } });
    if (removed.is_main || product?.image === removed.path) {
      const next = await this.prisma.productImage.findFirst({
        where: { product_id: productId },
        orderBy: { created_at: 'asc' },
      });
      if (next) {
        await this.prisma.productImage.update({ where: { id: next.id }, data: { is_main: true } });
      }
      await this.prisma.product.update({ where: { id: productId }, data: { image: next?.path ?? null } });
    }
    return removed;
  }

  async setMainImage(productId: number, imageId: number) {
    // Désactiver toutes les images principales
    await this.prisma.productImage.updateMany({
      where: { product_id: productId },
      data: { is_main: false },
    });

    // Activer la nouvelle image principale et l'afficher en boutique
    const main = await this.prisma.productImage.update({
      where: {
        id: imageId,
        product_id: productId,
      },
      data: { is_main: true },
    });
    await this.prisma.product.update({ where: { id: productId }, data: { image: main.path } });
    return main;
  }

  /**
   * Récupère les produits populaires (les plus vus)
   */
  async findPopular(limit: number = 10) {
    return this.prisma.product.findMany({
      where: {
        is_active: true,
        deleted_at: null,
      },
      orderBy: [
        { views: 'desc' },
        { created_at: 'desc' },
      ],
      take: limit,
      include: {
        category: true,
      },
    });
  }

  /**
   * Récupère les produits en vedette (admin can choose which products are featured)
   */
  async findFeatured(limit: number = 10) {
    return this.prisma.product.findMany({
      where: {
        is_active: true,
        deleted_at: null,
        is_featured: true,
      },
      orderBy: [
        { created_at: 'desc' },
      ],
      take: limit,
      include: {
        category: true,
      },
    });
  }

  /**
   * Récupère un produit par catégorie (premier produit de chaque catégorie)
   */
  async findOnePerCategory() {
    const categories = await this.prisma.category.findMany({
      where: { is_active: true, deleted_at: null },
      orderBy: { display_order: 'asc' },
    });

    const products = [];
    for (const cat of categories) {
      const product = await this.prisma.product.findFirst({
        where: {
          category_id: cat.id,
          is_active: true,
          deleted_at: null,
        },
        orderBy: { created_at: 'desc' },
        include: { category: true },
      });
      if (product) {
        products.push(product);
      }
    }
    return products;
  }

  /**
   * Récupère les produits vedettes (les plus populaires par views + récents)
   */
  async findTopProducts(limit: number = 6) {
    return this.prisma.product.findMany({
      where: {
        is_active: true,
        deleted_at: null,
      },
      orderBy: [
        { views: 'desc' },
        { created_at: 'desc' },
      ],
      take: limit,
      include: {
        category: true,
      },
    });
  }
}
