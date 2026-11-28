import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';

const SOCIALS = [
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61585606950069', icon: 'ri-facebook-fill' },
  { label: 'Instagram', href: 'https://www.instagram.com/ikigai_market01/', icon: 'ri-instagram-line' },
  { label: 'TikTok', href: 'https://www.tiktok.com/@ikigai_market', icon: 'ri-tiktok-fill' },
  { label: 'WhatsApp', href: 'https://wa.me/221787152818', icon: 'ri-whatsapp-line' },
];

const LINKS = [
  {
    title: 'Boutique',
    items: [
      { to: '/catalog', label: 'Catalogue' },
      { to: '/promotions', label: 'Promotions' },
      { to: '/wishlist', label: 'Favoris' },
      { to: '/cart', label: 'Panier' },
    ],
  },
  {
    title: 'Mon compte',
    items: [
      { to: '/account', label: 'Mes commandes' },
      { to: '/login', label: 'Connexion' },
      { to: '/register', label: 'Créer un compte' },
      { to: '/contact', label: 'Nous contacter' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-200 bg-white sm:mt-24">
      <div className="site-container grid gap-10 py-12 sm:py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="max-w-sm">
          <img src="/logo.png" alt="IKIGAÏ Market" width={239} height={96} loading="lazy" className="h-10 w-auto" />
          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            Votre supermarché en ligne à Guédiawaye : produits frais et locaux, livrés chez vous.
          </p>
          <ul className="mt-5 flex gap-2">
            {SOCIALS.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-lg text-gray-700 transition hover:bg-gray-900 hover:text-white"
                >
                  <i className={s.icon} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {LINKS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-semibold text-gray-900">{group.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-sm text-gray-600 transition hover:text-gray-900">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="text-sm font-semibold text-gray-900">Service client</h2>
          <ul className="mt-4 space-y-3 text-sm text-gray-600">
            <li>
              <a href="tel:+221787152818" className="flex items-center gap-2.5 hover:text-gray-900">
                <Phone className="h-4 w-4 text-gray-400" aria-hidden="true" />
                +221 78 715 28 18
              </a>
            </li>
            <li>
              <a href="mailto:ikigaimarket01@gmail.com" className="flex items-center gap-2.5 hover:text-gray-900">
                <Mail className="h-4 w-4 text-gray-400" aria-hidden="true" />
                ikigaimarket01@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-gray-400" aria-hidden="true" />
              Du lundi au samedi, 8 h – 20 h
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              Cité Serigne Saliou, villa n° 47, Guédiawaye, Dakar
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-100">
        <div className="site-container flex flex-col items-center justify-between gap-3 py-6 text-xs text-gray-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} IKIGAÏ Market ·{' '}
            <Link to="/conditions" className="hover:text-gray-900 hover:underline">
              Conditions générales et confidentialité
            </Link>
          </p>
          <p className="flex items-center gap-2">
            Paiement sécurisé
            <img src="/images/wave.png" alt="Wave" className="h-5 w-auto" loading="lazy" />
            <img src="/images/om.png" alt="Orange Money" className="h-5 w-auto" loading="lazy" />
          </p>
        </div>
      </div>
    </footer>
  );
}
