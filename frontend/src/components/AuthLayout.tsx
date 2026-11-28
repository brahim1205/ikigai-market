import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import heroImage from '../assets/images/hero-produce.webp';
import SEOHead from './SEOHead';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Mise en page des écrans de compte (connexion, inscription, mot de passe oublié) :
 * formulaire à gauche, photo à droite sur grand écran.
 */
export default function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <>
      <SEOHead title={`${title} - IKIGAÏ Market`} description={subtitle ?? title} />
      <div className="grid min-h-dvh bg-white lg:grid-cols-2">
        <div className="flex flex-col px-6 py-6 sm:px-12">
          <div className="flex items-center justify-between">
            <Link to="/" aria-label="IKIGAÏ Market, accueil">
              <img src="/logo.png" alt="IKIGAÏ Market" width={239} height={96} className="h-9 w-auto" />
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Boutique
            </Link>
          </div>

          <main id="contenu" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
            <h1 className="text-3xl font-bold">{title}</h1>
            {subtitle && <p className="mt-2 text-gray-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-sm text-gray-600">{footer}</div>}
          </main>
        </div>

        <div className="relative hidden overflow-hidden bg-sand lg:block" aria-hidden="true">
          <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_center]" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 via-transparent to-transparent" />
          <p className="absolute inset-x-0 bottom-0 p-12 text-2xl font-semibold leading-snug text-white">
            Le meilleur du marché,
            <br />
            livré chez vous.
          </p>
        </div>
      </div>
    </>
  );
}
