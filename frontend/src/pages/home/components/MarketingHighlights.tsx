import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import vanImage from '../../../assets/images/delivery-van.webp';

const STEPS = [
  { n: '1', title: 'Commandez en ligne', text: 'Parcourez les rayons et remplissez votre panier en quelques minutes.' },
  { n: '2', title: 'Payez comme vous voulez', text: 'Wave, Orange Money, ou au moment du retrait.' },
  { n: '3', title: 'Recevez chez vous', text: 'Livraison sous 24 à 48 h, produits frais et bien emballés.' },
];

/** Encart « comment ça marche » avec la photo du véhicule de livraison. */
export default function MarketingHighlights() {
  return (
    <section aria-labelledby="how-title" className="mt-12 sm:mt-16">
      <div className="grid overflow-hidden rounded-3xl bg-white ring-1 ring-gray-900/5 lg:grid-cols-2">
        <img
          src={vanImage}
          alt="Camionnette de livraison IKIGAÏ Market"
          width={1000}
          height={667}
          loading="lazy"
          className="h-64 w-full object-cover sm:h-80 lg:h-full"
        />
        <div className="p-6 sm:p-10 lg:p-12">
          <h2 id="how-title" className="text-2xl font-bold sm:text-3xl">
            Vos courses, sans vous déplacer
          </h2>
          <ol className="mt-8 space-y-6">
            {STEPS.map((step) => (
              <li key={step.n} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gray-900 text-sm font-bold text-white">
                  {step.n}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            to="/catalog"
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            Commencer mes courses
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
