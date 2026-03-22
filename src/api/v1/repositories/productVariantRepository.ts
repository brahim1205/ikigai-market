import { prisma } from '../../../core/prisma/client';
import { ProductVariant } from '@prisma/client';

export class ProductVariantRepository {
  /**
   * Récupère tous les variants d'un produit
   */
  async findByProductId(productId: number): Promise<ProductVariant[]> {
    return prisma.productVariant.findMany({
      where: { product_id: productId, is_active: true },
      orderBy: { created_at: 'desc' },
    });
  }

  /**
   * Récupère un variant par ID
   */
  async findById(id: number): Promise<ProductVariant | null> {
    return prisma.productVariant.findUnique({
      where: { id },
    });
  }

  /**
   * Récupère un variant par ses options
   */
  async findByOptions(
    productId: number,
    color?: string | null,
    size?: string | null,
    weight?: string | null
  ): Promise<ProductVariant | null> {
    return prisma.productVariant.findFirst({
      where: {
        product_id: productId,
        color: color || null,
        size: size || null,
        weight: weight || null,
        is_active: true,
      },
    });
  }

  /**
   * Crée un nouveau variant
   */
  async create(data: {
    product_id: number;
    color?: string;
    size?: string;
    weight?: string;
    price?: number;
    original_price?: number;
    stock?: number;
    sku?: string;
    image?: string;
  }): Promise<ProductVariant> {
    return prisma.productVariant.create({
      data: {
        product_id: data.product_id,
        color: data.color,
        size: data.size,
        weight: data.weight,
        price: data.price ?? 0,
        original_price: data.original_price ?? null,
        stock: data.stock || 0,
        sku: data.sku,
        image: data.image,
        is_active: true,
      },
    });
  }

  /**
   * Crée plusieurs variants en une seule opération
   */
  async createMany(variants: Array<{
    product_id: number;
    color?: string;
    size?: string;
    weight?: string;
    price?: number;
    original_price?: number;
    stock?: number;
    sku?: string;
    image?: string;
  }>): Promise<number> {
    const created = await prisma.productVariant.createMany({
      data: variants.map((v) => ({
        product_id: v.product_id,
        color: v.color || null,
        size: v.size || null,
        weight: v.weight || null,
        price: v.price ?? 0,
        original_price: v.original_price ?? null,
        stock: v.stock || 0,
        sku: v.sku || null,
        image: v.image || null,
        is_active: true,
      })),
    });
    return created.count;
  }

  /**
   * Met à jour un variant
   */
  async update(
    id: number,
    data: {
      color?: string;
      size?: string;
      weight?: string;
      price?: number;
      original_price?: number;
      stock?: number;
      sku?: string;
      image?: string;
      is_active?: boolean;
    }
  ): Promise<ProductVariant> {
    return prisma.productVariant.update({
      where: { id },
      data,
    });
  }

  /**
   * Supprime un variant
   */
  async delete(id: number): Promise<void> {
    await prisma.productVariant.delete({
      where: { id },
    });
  }

  /**
   * Supprime tous les variants d'un produit
   */
  async deleteByProductId(productId: number): Promise<number> {
    const deleted = await prisma.productVariant.deleteMany({
      where: { product_id: productId },
    });
    return deleted.count;
  }

  /**
   * Met à jour le stock d'un variant
   */
  async updateStock(id: number, quantity: number): Promise<ProductVariant> {
    return prisma.productVariant.update({
      where: { id },
      data: {
        stock: {
          increment: quantity,
        },
      },
    });
  }

  /**
   * Récupère les options uniques disponibles pour un produit
   */
  async getAvailableOptions(productId: number): Promise<{
    colors: string[];
    sizes: string[];
    weights: string[];
  }> {
    const variants = await prisma.productVariant.findMany({
      where: { product_id: productId, is_active: true },
      select: { color: true, size: true, weight: true },
    });

    const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))] as string[];
    const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))] as string[];
    const weights = [...new Set(variants.map((v) => v.weight).filter(Boolean))] as string[];

    return { colors, sizes, weights };
  }
}

export const productVariantRepository = new ProductVariantRepository();
