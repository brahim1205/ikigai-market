import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Leaf, ShieldCheck } from 'lucide-react';
import heroImage from '../../../assets/images/hero-produce.webp';
import heroImageMobile from '../../../assets/images/hero-produce-mobile.webp';

const PROMISES = [
  { icon: Truck, label: 'Livraison sous 24 à 48 h' },
  { icon: Leaf, label: 'Produits frais et locaux' },
  { icon: ShieldCheck, label: 'Wave, Orange Money ou au retrait' },
];

/** Bandeau d'accueil : message, deux actions et les trois engagements de la boutique. */
export default function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pt-4 sm:pt-6">
      <div className="relative isolate overflow-hidden rounded-3xl bg-sand">
        <picture>
          <source media="(max-width: 767px)" srcSet={heroImageMobile} />
          <img
            src={heroImage}
            alt=""
            width={1536}
            height={512}
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-right"
          />
        </picture>
        {/* Voile clair à gauche pour garder le texte lisible sur la photo */}
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-t from-sand via-sand/85 to-sand/10 md:bg-gradient-to-r md:from-sand md:via-sand/80 md:to-transparent"
          aria-hidden="true"
        />

        <div className="flex min-h-[22rem] flex-col justify-end px-6 py-8 sm:px-10 sm:py-12 md:min-h-[28rem] md:max-w-xl md:justify-center lg:min-h-[30rem] lg:max-w-2xl lg:px-14">
          <p className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-gray-800 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
            Guédiawaye · Dakar
          </p>
          <h1 id="hero-title" className="text-[2rem] font-extrabold leading-[1.1] sm:text-5xl lg:text-[3.5rem]">
            Le meilleur du marché, livré chez vous.
          </h1>
          <p className="mt-4 max-w-md text-base text-gray-700 sm:text-lg">
            Fruits, légumes, produits de la mer et condiments du Sénégal, choisis avec soin.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/catalog"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-gray-900 px-6 text-sm font-semibold text-white transition hover:bg-gray-800 active:scale-[0.98]"
            >
              Faire mes courses
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link
              to="/promotions"
              className="inline-flex h-12 items-center rounded-full bg-white/80 px-6 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/10 backdrop-blur transition hover:bg-white"
            >
              Voir les promotions
            </Link>
          </div>
        </div>
      </div>

      <ul className="snap-row -mx-4 mt-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0">
        {PROMISES.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-3 whitespace-nowrap rounded-2xl bg-white px-4 py-3 text-sm font-medium text-gray-800 ring-1 ring-gray-900/5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
