import { Link } from 'react-router-dom';
import SectionHeader from '../../../components/ui/SectionHeader';
import { usePublicCategories, usePublicProducts } from '../../../hooks/useCatalog';
import { formatCategoryName, productImage, sizedImage } from '../../../lib/product';

/**
 * Rangée de catégories. Les catégories n'ont pas d'image propre : chaque tuile reprend
 * la photo d'un produit en stock de la catégorie, ce qui reste à jour sans saisie côté admin.
 */
export default function Categories() {
  const { data: categories = [], isLoading } = usePublicCategories();
  const { data: products = [] } = usePublicProducts();

  const visible = categories.filter((c) => (c.product_count ?? 1) > 0);

  if (!isLoading && visible.length === 0) return null;

  const coverFor = (categoryId: number) => {
    const inCategory = products.filter((p) => p.category_id === categoryId && productImage(p));
    const pick = inCategory.find((p) => p.stock > 0) ?? inCategory[0];
    return pick ? productImage(pick) : null;
  };

  return (
    <section aria-labelledby="categories-title" className="mt-12 sm:mt-16">
      <SectionHeader id="categories-title" title="Rayons" action={{ label: 'Tout le catalogue', to: '/catalog' }} />

      <ul className="snap-row -mx-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 md:grid-cols-5">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="w-36 sm:w-auto" aria-hidden="true">
                <div className="aspect-[4/5] animate-pulse rounded-2xl bg-gray-100" />
              </li>
            ))
          : visible.map((category) => {
              const cover = category.image || coverFor(category.id);
              return (
                <li key={category.id} className="w-36 sm:w-auto">
                  <Link
                    to={`/catalog?category=${category.id}`}
                    className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-gray-100"
                  >
                    {cover && (
                      <img
                        src={sizedImage(cover, 400)}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-gray-900/75 via-gray-900/10 to-transparent" aria-hidden="true" />
                    <span className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                      <span className="block text-base font-semibold">{formatCategoryName(category.name)}</span>
                      {category.product_count !== undefined && (
                        <span className="block text-xs text-white/80">
                          {category.product_count} produit{category.product_count > 1 ? 's' : ''}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
      </ul>
    </section>
  );
}
