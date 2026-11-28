import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MailX, Check } from 'lucide-react';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import { ActionButton, FormAlert } from '../../components/ui/Form';
import { apiRequest } from '../../lib/apiClient';

/**
 * Désinscription de la newsletter depuis le lien des emails.
 * La personne confirme d'un clic : les antispams qui ouvrent les liens ne désinscrivent personne.
 */
export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const confirm = async () => {
    setStatus('sending');
    try {
      await apiRequest('/newsletter/unsubscribe', { method: 'POST', skipAuth: true, body: JSON.stringify({ email, token }) });
      try {
        localStorage.removeItem('ikigai-newsletter-popup-subscribed-email');
      } catch {
        /* stockage indisponible */
      }
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setError((err as Error).message || 'La désinscription n’a pas pu être enregistrée.');
    }
  };

  const valid = Boolean(email && token);

  return (
    <>
      <SEOHead title="Désinscription - IKIGAÏ Market" description="Se désinscrire de la newsletter IKIGAÏ Market" />
      <CommonNavbar />
      <main id="contenu" className="site-container max-w-lg py-16 text-center sm:py-24">
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${status === 'done' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
          {status === 'done' ? <Check className="h-6 w-6" aria-hidden="true" /> : <MailX className="h-6 w-6" aria-hidden="true" />}
        </span>
        {status === 'done' ? (
          <>
            <h1 className="mt-5 text-3xl font-bold">C’est fait</h1>
            <p className="mt-2 text-gray-600">
              <span className="font-medium text-gray-900">{email}</span> ne recevra plus la newsletter. Vous pouvez vous réinscrire à tout moment depuis l’accueil.
            </p>
            <Link to="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800">
              Retour à la boutique
            </Link>
          </>
        ) : !valid ? (
          <>
            <h1 className="mt-5 text-3xl font-bold">Lien incomplet</h1>
            <p className="mt-2 text-gray-600">Utilisez le lien « Se désinscrire » présent en bas de nos emails, ou contactez-nous.</p>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-3xl font-bold">Se désinscrire de la newsletter ?</h1>
            <p className="mt-2 text-gray-600">
              Vous ne recevrez plus nos promotions et arrivages à l’adresse <span className="font-medium text-gray-900">{email}</span>.
            </p>
            {status === 'error' && (
              <div className="mt-6 text-left">
                <FormAlert>{error}</FormAlert>
              </div>
            )}
            <div className="mx-auto mt-8 max-w-xs space-y-3">
              <ActionButton type="button" variant="dark" onClick={confirm} loading={status === 'sending'} loadingLabel="Désinscription…">
                Confirmer la désinscription
              </ActionButton>
              <Link to="/" className="block text-sm font-medium text-gray-600 hover:text-gray-900">
                Non, rester inscrit
              </Link>
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
