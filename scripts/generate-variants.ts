/**
 * Script pour générer automatiquement les variants de produits
 * Usage: npx ts-node scripts/generate-variants.ts
 */

import { prisma } from '../src/core/prisma/client';
import crypto from 'crypto';

interface VariantCombination {
  color?: string;
  size?: string;
  weight?: string;
}

function parseJsonArray(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateCombinations(options: {
  colors: string[];
  sizes: string[];
  weights: string[];
}): VariantCombination[] {
  const combinations: VariantCombination[] = [];

  if (options.colors.length === 0 && options.sizes.length === 0 && options.weights.length === 0) {
    return combinations;
  }

  const colors = options.colors.length > 0 ? options.colors : [''];
  const sizes = options.sizes.length > 0 ? options.sizes : [''];
  const weights = options.weights.length > 0 ? options.weights : [''];

  for (const color of colors) {
    for (const size of sizes) {
      for (const weight of weights) {
        if (!color && !size && !weight) continue;
        
        combinations.push({
          color: color || undefined,
          size: size || undefined,
          weight: weight || undefined,
        });
      }
    }
  }

  return combinations;
}

function generateSKU(productId: number, variant: VariantCombination): string {
  const parts = [
    'IKG',
    productId.toString().padStart(4, '0'),
    variant.color?.substring(0, 2)?.toUpperCase() || '',
    variant.size?.toUpperCase() || '',
    variant.weight?.replace(/[^0-9]/g, '') || '',
  ];
  return parts.join('-') + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
}

async function generateVariantsForProduct(productId: number): Promise<number> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    console.error(`Produit ${productId} non trouve`);
    return 0;
  }

  const colors = parseJsonArray(product.colors);
  const sizes = parseJsonArray(product.sizes);
  const weights = parseJsonArray(product.weights);

  console.log(`\nProduit: ${product.name} (ID: ${productId})`);
  console.log(`  Couleurs: ${colors.join(', ') || 'Aucune'}`);
  console.log(`  Tailles: ${sizes.join(', ') || 'Aucune'}`);
  console.log(`  Poids: ${weights.join(', ') || 'Aucun'}`);

  const combinations = generateCombinations({ colors, sizes, weights });

  if (combinations.length === 0) {
    console.log('  Aucune variant a generer');
    return 0;
  }

  await prisma.productVariant.deleteMany({
    where: { product_id: productId },
  });

  const variants = combinations.map((variant) => ({
    product_id: productId,
    color: variant.color,
    size: variant.size,
    weight: variant.weight,
    price: product.price,
    original_price: product.original_price,
    stock: product.stock,
    sku: generateSKU(productId, variant),
  }));

  await prisma.productVariant.createMany({
    data: variants,
  });

  await prisma.product.update({
    where: { id: productId },
    data: { has_variants: true },
  });

  console.log(`  -> ${variants.length} variants generes`);
  return variants.length;
}

async function main() {
  console.log("Generation des variants de produits");
  console.log("===================================\n");

  try {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { colors: { not: null } },
          { sizes: { not: null } },
          { weights: { not: null } },
        ],
      },
      select: {
        id: true,
        name: true,
        colors: true,
        sizes: true,
        weights: true,
      },
    });

    if (products.length === 0) {
      console.log("Aucun produit avec des options configurees.");
      console.log("Configurez les options (colors, sizes, weights) sur les produits.");
      process.exit(0);
    }

    console.log(`${products.length} produit(s) a traiter\n`);

    let totalVariants = 0;
    for (const product of products) {
      const count = await generateVariantsForProduct(product.id);
      totalVariants += count;
    }

    console.log("\n===================================");
    console.log(`Termine! ${totalVariants} variants generes.`);
    console.log("===================================\n");

  } catch (error) {
    console.error("Erreur:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
