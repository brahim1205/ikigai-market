import { Link } from 'react-router-dom';
import CommonNavbar from '../components/CommonNavbar';
import Footer from './home/components/Footer';
import SEOHead from '../components/SEOHead';

export default function NotFound() {
  return (
    <>
      <SEOHead title="Page introuvable - IKIGAÏ Market" description="Cette page n'existe pas." />
      <CommonNavbar />
      <main id="contenu" className="site-container flex flex-col items-center py-24 text-center sm:py-32">
        <p className="text-sm font-semibold text-brand-700">Erreur 404</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Page introuvable</h1>
        <p className="mt-4 max-w-md text-gray-500">Le lien est peut-être ancien, ou la page a été déplacée.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800">
            Retour à l’accueil
          </Link>
          <Link
            to="/catalog"
            className="inline-flex h-12 items-center rounded-full bg-white px-6 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
          >
            Voir le catalogue
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
