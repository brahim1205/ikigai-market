const highlights = [
  {
    id: 'delivery',
    icon: 'ri-truck-line',
    title: 'Livraison rapide',
    description: 'Des produits livrés vite, frais et bien emballés, sous 24 à 48 h.',
  },
  {
    id: 'quality',
    icon: 'ri-leaf-line',
    title: 'Qualité garantie',
    description: 'Une sélection fraîche, locale et rigoureusement choisie.',
  },
  {
    id: 'payment',
    icon: 'ri-shield-check-line',
    title: 'Paiement sécurisé',
    description: 'Orange Money, Wave ou paiement au retrait, en toute sérénité.',
  },
];

/** Engagements de la boutique : cartes sobres et homogènes, aux couleurs de la marque. */
export default function MarketingHighlights() {
  return (
    <section className="mb-8 sm:mb-12" aria-labelledby="highlights-title">
      <div className="mb-6 sm:mb-8">
        <h2 id="highlights-title" className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
          Pourquoi choisir IKIGAÏ Market
        </h2>
        <p className="text-sm sm:text-base text-gray-600">
          Une expérience simple, sûre et de qualité pour vos achats du quotidien.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {highlights.map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-gray-100 bg-white p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-12 h-12 rounded-lg bg-brand-soft text-brand flex items-center justify-center mb-4">
              <i className={`${item.icon} text-2xl`} aria-hidden="true"></i>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-2">{item.title}</h3>
            <p className="text-sm text-gray-600 leading-6">{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
