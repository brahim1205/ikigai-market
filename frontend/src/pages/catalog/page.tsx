import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX, WifiOff, X } from 'lucide-react';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import ProductTile, { ProductGrid, ProductTileSkeleton } from '../../components/product/ProductTile';
import { usePublicCategories, usePublicProducts } from '../../hooks/useCatalog';
import { categoryLabel, formatCategoryName, isInStock, productPrice, type PublicProduct } from '../../lib/product';

const SORTS = {
  relevance: { label: 'Disponibles d’abord', fn: (a: PublicProduct, b: PublicProduct) => Number(isInStock(b)) - Number(isInStock(a)) || a.name.localeCompare(b.name, 'fr') },
  name: { label: 'Nom (A → Z)', fn: (a: PublicProduct, b: PublicProduct) => a.name.localeCompare(b.name, 'fr') },
  'price-low': { label: 'Prix croissant', fn: (a: PublicProduct, b: PublicProduct) => productPrice(a) - productPrice(b) },
  'price-high': { label: 'Prix décroissant', fn: (a: PublicProduct, b: PublicProduct) => productPrice(b) - productPrice(a) },
  newest: {
    label: 'Plus récents',
    fn: (a: PublicProduct, b: PublicProduct) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
  },
} as const;
type SortKey = keyof typeof SORTS;

/** Comparaison insensible à la casse et aux accents (« epice » trouve « Épicé ») */
const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const { data: products = [], isLoading, isError, refetch } = usePublicProducts();
  const { data: categories = [] } = usePublicCategories();

  const categoryParam = params.get('category') ?? 'all';
  const query = params.get('q') ?? '';
  const sort = (params.get('sort') as SortKey) in SORTS ? (params.get('sort') as SortKey) : 'relevance';
  const onlyAvailable = params.get('dispo') === '1';

  // Accepte un identifiant ou un slug/nom (anciens liens)
  const activeCategory = categories.find(
    (c) => String(c.id) === categoryParam || c.slug === categoryParam || c.name.toLowerCase() === categoryParam.toLowerCase()
  );

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '' || value === 'all') next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return products
      .filter((p) => (activeCategory ? p.category_id === activeCategory.id : categoryParam === 'all'))
      .filter((p) => !q || normalize(p.name).includes(q) || normalize(categoryLabel(p)).includes(q))
      .filter((p) => !onlyAvailable || isInStock(p))
      .sort(SORTS[sort].fn);
  }, [products, activeCategory, categoryParam, query, onlyAvailable, sort]);

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';
  const title = activeCategory ? formatCategoryName(activeCategory.name) : query ? `Résultats pour « ${query} »` : 'Catalogue';

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
      active ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-900/10 hover:ring-gray-900/25'
    }`;

  return (
    <>
      <SEOHead
        title={`${title} - IKIGAÏ Market`}
        description="Tout le catalogue IKIGAÏ Market : fruits, légumes, produits de la mer et condiments, livrés à Dakar."
        canonical={`${siteUrl}/catalog`}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Catalogue - IKIGAÏ Market',
          url: `${siteUrl}/catalog`,
        }}
      />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <header className="mb-6">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          {!isLoading && !isError && (
            <p className="mt-2 text-sm text-gray-500">
              {results.length} produit{results.length > 1 ? 's' : ''}
            </p>
          )}
        </header>

        {/* Rayons */}
        <nav aria-label="Rayons" className="snap-row -mx-4 mb-4 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => update({ category: null })} className={chip(!activeCategory && categoryParam === 'all')} aria-pressed={!activeCategory && categoryParam === 'all'}>
            Tout
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => update({ category: String(c.id) })}
              className={chip(activeCategory?.id === c.id)}
              aria-pressed={activeCategory?.id === c.id}
            >
              {formatCategoryName(c.name)}
            </button>
          ))}
        </nav>

        {/* Barre d'outils */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-gray-200 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => update({ dispo: e.target.checked ? '1' : null })}
                className="h-4 w-4 rounded border-gray-300 text-brand accent-brand"
              />
              Disponibles uniquement
            </label>
            {query && (
              <button
                type="button"
                onClick={() => update({ q: null })}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 py-1 pl-3 pr-2 text-sm text-gray-700 hover:bg-gray-200"
              >
                « {query} »
                <X className="h-3.5 w-3.5" aria-label="Effacer la recherche" />
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-500">
            Trier par
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'relevance' ? null : e.target.value })}
              className="rounded-full border-0 bg-white py-2 pl-3 pr-8 text-sm font-medium text-gray-900 ring-1 ring-gray-900/10 focus:ring-2 focus:ring-gray-900"
            >
              {Object.entries(SORTS).map(([key, s]) => (
                <option key={key} value={key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isLoading ? (
          <ProductGrid>
            {Array.from({ length: 12 }).map((_, i) => (
              <ProductTileSkeleton key={i} />
            ))}
          </ProductGrid>
        ) : isError ? (
          <div role="alert" className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-gray-900/5">
            <WifiOff className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold">Impossible de charger les produits</h2>
            <p className="mt-1 text-sm text-gray-500">Vérifiez votre connexion puis réessayez.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-6 h-11 rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Réessayer
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-gray-900/5">
            <SearchX className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold">Aucun produit trouvé</h2>
            <p className="mt-1 text-sm text-gray-500">Essayez un autre mot ou un autre rayon.</p>
            <button
              type="button"
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
              className="mt-6 h-11 rounded-full bg-white px-6 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/30"
            >
              Voir tout le catalogue
            </button>
          </div>
        ) : (
          <ProductGrid>
            {results.map((p, i) => (
              <ProductTile key={p.id} product={p} priority={i < 4} />
            ))}
          </ProductGrid>
        )}
      </main>

      <Footer />
    </>
  );
}
