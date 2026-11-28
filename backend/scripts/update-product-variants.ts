import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Update Miel product with variant options
  const result = await prisma.product.updateMany({
    where: {
      name: {
        contains: 'Miel',
        mode: 'insensitive'
      }
    },
    data: {
      has_variants: true,
      colors: JSON.stringify(['Amber', 'Dark', 'Light']),
      weights: JSON.stringify(['250ml', '500ml', '1L'])
    }
  });

  console.log(`Updated ${result.count} products`);
  
  // Verify the update
  const products = await prisma.product.findMany({
    where: {
      name: {
        contains: 'Miel',
        mode: 'insensitive'
      }
    },
    select: {
      id: true,
      name: true,
      has_variants: true,
      colors: true,
      weights: true
    }
  });
  
  console.log('Updated products:', JSON.stringify(products, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
