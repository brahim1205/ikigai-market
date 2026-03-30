const highlights = [
  {
    id: 'highlight-1',
    icon: 'ri-truck-line',
    badge: 'Express',
    title: 'Livraison rapide',
    description:
      'Des produits livrés vite, frais et bien emballés.',
    metric: '24h - 48h',
    footer: 'Suivi simple et réception soignée',
    accent: 'from-orange-500 to-[#FE7C04]',
    soft: 'bg-orange-50/80 border-orange-100',
    iconBg: 'bg-white/20 text-white',
  },
  {
    id: 'highlight-2',
    icon: 'ri-leaf-line',
    badge: 'Fraîcheur',
    title: 'Qualité garantie',
    description:
      'Une sélection fraîche, locale et rigoureusement choisie.',
    metric: 'Sélection premium',
    footer: 'Produits choisis avec exigence',
    accent: 'from-green-500 to-emerald-600',
    soft: 'bg-green-50/80 border-green-100',
    iconBg: 'bg-white/20 text-white',
  },
  {
    id: 'highlight-3',
    icon: 'ri-shield-check-line',
    badge: 'Confiance',
    title: 'Paiement sécurisé',
    description:
      'Un parcours d’achat simple, fiable et sécurisé.',
    metric: 'Transactions protégées',
    footer: 'Une expérience d’achat sereine',
    accent: 'from-blue-500 to-indigo-600',
    soft: 'bg-blue-50/80 border-blue-100',
    iconBg: 'bg-white/20 text-white',
  },
];

export default function MarketingHighlights() {
  return (
    <section className="mb-8 sm:mb-12">
      <div className="relative overflow-hidden rounded-[28px] border border-orange-100 bg-gradient-to-br from-[#fff7ed] via-white to-[#fff1e8] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12 shadow-lg">
        <div className="absolute -top-16 -right-10 w-40 h-40 bg-orange-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-16 -left-10 w-44 h-44 bg-amber-200/30 rounded-full blur-3xl" />

        <div className="relative flex items-center justify-between mb-6 sm:mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-orange-100 text-xs font-semibold uppercase tracking-[0.18em] text-[#FE7C04] mb-3">
              <span className="w-2 h-2 rounded-full bg-[#FE7C04]" />
              Nos engagements
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
              Pourquoi choisir IKIGAÏ Market
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-7">
              Une expérience plus simple, plus sûre et plus qualitative pour vos achats du quotidien.
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        {highlights.map((item) => (
          <article
            key={item.id}
            className={`group relative overflow-hidden rounded-3xl border ${item.soft} bg-white/90 backdrop-blur-sm shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-300`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${item.accent} opacity-95`} />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.28),transparent_35%)]" />
            <div className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-white/10" />
            <div className="absolute right-6 top-16 w-16 h-16 rounded-full border border-white/15" />

            <div className="relative p-5 text-white sm:p-5">
              <div className="flex items-start justify-between gap-4 mb-6">
                <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide border border-white/15">
                  {item.badge}
                </span>
                <div className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center backdrop-blur-sm shadow-lg`}>
                <i className={`${item.icon} text-xl`}></i>
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-bold mb-2">
                {item.title}
              </h3>

              <p className="text-sm text-white/90 leading-6 mb-4">
                {item.description}
              </p>

              <div className="flex items-end justify-between gap-4 pt-4 border-t border-white/15">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-white/65 mb-1">
                    Promesse
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {item.metric}
                  </p>
                </div>
                <p className="max-w-[8rem] text-right text-xs text-white/75 leading-5">
                  {item.footer}
                </p>
              </div>
            </div>
          </article>
        ))}
        </div>
      </div>
    </section>
  );
}
