import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function addSampleImages() {
  try {
    console.log("🖼️ Ajout d'images temporaires aux produits...\n");

    // Images temporaires depuis un service d'images gratuit
    const sampleImages = {
      'Test Product':
        'https://readdy.ai/api/search-image?query=generic%20product%20placeholder%20clean%20white%20background%20professional%20product%20photography%20minimalist%20design&width=400&height=400&seq=sample1&orientation=squarish',
      'Pommes rouges':
        'https://readdy.ai/api/search-image?query=red%20apples%20fresh%20organic%20fruit%20clean%20white%20background%20professional%20food%20photography%20vibrant%20colors%20healthy%20produce&width=400&height=400&seq=sample2&orientation=squarish',
      Tomates:
        'https://readdy.ai/api/search-image?query=fresh%20red%20tomatoes%20organic%20vegetables%20clean%20white%20background%20professional%20food%20photography%20vibrant%20colors%20ripe%20produce&width=400&height=400&seq=sample3&orientation=squarish',
    };

    for (const [productName, imageUrl] of Object.entries(sampleImages)) {
      const product = await prisma.product.findFirst({
        where: { name: productName },
      });

      if (product && !product.image) {
        await prisma.product.update({
          where: { id: product.id },
          data: { image: imageUrl },
        });
        console.log(`✅ Image ajoutée à "${productName}"`);
      } else if (product) {
        console.log(`⏭️ "${productName}" a déjà une image`);
      } else {
        console.log(`❌ Produit "${productName}" non trouvé`);
      }
    }

    // Ajouter une image à la catégorie
    const category = await prisma.category.findFirst({
      where: { name: 'Fruits & Légumes' },
    });

    if (category && !category.image) {
      const categoryImage =
        'https://readdy.ai/api/search-image?query=fruits%20and%20vegetables%20assortment%20fresh%20organic%20produce%20colorful%20grocery%20display%20clean%20background%20professional%20food%20photography&width=600&height=400&seq=category1&orientation=landscape';

      await prisma.category.update({
        where: { id: category.id },
        data: { image: categoryImage },
      });
      console.log(`✅ Image ajoutée à la catégorie "${category.name}"`);
    }

    console.log('\n🎉 Images temporaires ajoutées avec succès !');
    console.log(
      "💡 Les images proviennent d'un service gratuit et peuvent être remplacées par des vraies images uploadées."
    );
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addSampleImages();
