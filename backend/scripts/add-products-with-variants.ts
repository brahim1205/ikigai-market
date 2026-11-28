import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Adding products with variants...\n');

  const productsWithVariants = [
    {
      name: 'T-Shirt Coton',
      description: 'T-shirt en coton bio de haute qualité',
      price: 5000,
      category_id: 13,
      stock: 100,
      unit: 'pcs',
      colors: ['Rouge', 'Bleu', 'Noir', 'Blanc'],
      sizes: ['S', 'M', 'L', 'XL'],
    },
    {
      name: 'Sneakers Sport',
      description: 'Sneakers confortables pour le sport',
      price: 15000,
      category_id: 13,
      stock: 50,
      unit: 'pcs',
      colors: ['Noir', 'Blanc'],
      sizes: ['38', '39', '40', '41', '42', '43'],
    },
    {
      name: 'Jus de Fruits',
      description: 'Jus de fruits naturel multivitaminé',
      price: 1500,
      category_id: 11,
      stock: 200,
      unit: 'pack',
      colors: ['Orange', 'Pomme', 'Ananas'],
      sizes: ['330ml', '500ml', '1L'],
    },
    {
      name: 'Eau Gazeuse',
      description: 'Eau gazeuse naturelle',
      price: 500,
      category_id: 11,
      stock: 300,
      unit: 'pack',
      sizes: ['330ml', '500ml', '1.5L'],
    },
    {
      name: 'Pommes',
      description: 'Pommes rouges biologiques',
      price: 1500,
      category_id: 7,
      stock: 100,
      unit: 'kg',
      sizes: ['1kg', '2kg', '5kg'],
    },
  ];

  for (const prod of productsWithVariants) {
    const colors = prod.colors || [null];
    const sizes = prod.sizes || [null];

    const product = await prisma.product.create({
      data: {
        name: prod.name,
        description: prod.description,
        price: prod.price,
        category_id: prod.category_id,
        stock: prod.stock,
        unit: prod.unit,
        colors: JSON.stringify(colors.filter(c => c !== null)),
        sizes: JSON.stringify(sizes.filter(s => s !== null)),
        has_variants: true,
        is_active: true,
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
      },
    });
    console.log('✅ Created:', product.name, '(ID:', product.id + ')');

    for (const color of colors) {
      for (const size of sizes) {
        const variantPrice = prod.price * (Math.random() > 0.5 ? 1.1 : 0.9);
        await prisma.productVariant.create({
          data: {
            product_id: product.id,
            color: color,
            size: size,
            price: variantPrice,
            original_price: prod.price,
            stock: Math.floor(Math.random() * 20) + 5,
            is_active: true,
          },
        });
        console.log('   └─ Variant:', (color || 'default') + '/' + (size || 'default'));
      }
    }
  }

  console.log('\n✅ Done!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
