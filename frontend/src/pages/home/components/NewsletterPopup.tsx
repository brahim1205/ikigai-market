import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useAuthStore } from '../../../store/useAuthStore';
import { ApiError, apiRequest } from '../../../lib/apiClient';
import vanImage from '../../../assets/images/delivery-van.webp';

const SUBSCRIBED_KEY = 'ikigai-newsletter-popup-subscribed-email';
const DISMISSED_KEY = 'ikigai-newsletter-popup-dismissed-at';
const SNOOZE_MS = 14 * 24 * 3600 * 1000;
const MIN_DELAY_MS = 6000;
const FALLBACK_DELAY_MS = 20000;

/** La popup ne revient pas si la personne est inscrite, ou l'a fermée il y a moins de 14 jours. */
function shouldOffer(): boolean {
  try {
    if (localStorage.getItem(SUBSCRIBED_KEY)) return false;
    const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) || 0);
    return Date.now() - dismissedAt > SNOOZE_MS;
  } catch {
    return false;
  }
}

/**
 * Invitation à la newsletter sur l'accueil : <dialog> natif (focus piégé, Échap),
 * ouvert après un tiers de page parcouru ou 20 s, jamais dans les premières secondes.
 */
export default function NewsletterPopup() {
  const user = useAuthStore((s) => s.user);
  const ref = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState(user?.email ?? '');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shouldOffer()) return;
    const start = Date.now();
    let opened = false;

    const open = () => {
      if (opened || Date.now() - start < MIN_DELAY_MS || !shouldOffer()) return;
      if (document.querySelector('dialog[open]')) return; // ne pas empiler sur une autre fenêtre
      opened = true;
      ref.current?.showModal();
      cleanup();
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.33) open();
    };
    const timer = window.setTimeout(open, FALLBACK_DELAY_MS);
    window.addEventListener('scroll', onScroll, { passive: true });
    const cleanup = () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
    return cleanup;
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      /* stockage indisponible : la popup reviendra simplement plus tard */
    }
    ref.current?.close();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    setStatus('sending');
    setError('');
    try {
      await apiRequest('/newsletter/subscribe', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: normalized, source: 'home_popup' }),
      });
      localStorage.setItem(SUBSCRIBED_KEY, normalized);
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      setError(err instanceof ApiError && err.message ? err.message : "L'inscription n'a pas pu être enregistrée. Réessayez.");
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="popup-newsletter-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-3xl bg-white p-0 shadow-pop backdrop:bg-gray-900/50 backdrop:backdrop-blur-sm open:animate-scale-in"
    >
      <div className="grid sm:grid-cols-[1fr_1.1fr]">
        <img src={vanImage} alt="" className="h-44 w-full object-cover sm:h-full" />
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={dismiss}
            aria-label="Fermer"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {status === 'done' ? (
            <div className="flex h-full flex-col justify-center py-6" role="status">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <Check className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 id="popup-newsletter-title" className="mt-4 text-2xl font-bold">
                C’est noté !
              </h2>
              <p className="mt-2 text-gray-600">Vous recevrez nos promotions et arrivages par email.</p>
              <button type="button" onClick={() => ref.current?.close()} className="mt-6 h-11 w-fit rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800">
                Continuer mes courses
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Newsletter</p>
              <h2 id="popup-newsletter-title" className="mt-2 pr-8 text-2xl font-bold leading-tight">
                Les bonnes affaires, en premier
              </h2>
              <p className="mt-2 text-sm text-gray-600">Promotions, arrivages et nouveautés d’IKIGAÏ Market, directement dans votre boîte mail.</p>

              <form onSubmit={submit} className="mt-6 space-y-3">
                <label htmlFor="popup-newsletter-email" className="text-sm font-medium text-gray-900">
                  Adresse email
                </label>
                <input
                  id="popup-newsletter-email"
                  autoFocus
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'popup-newsletter-error' : undefined}
                  className="block h-12 w-full rounded-xl border-0 px-4 text-[15px] ring-1 ring-inset ring-gray-900/15 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
                {error && (
                  <p id="popup-newsletter-error" role="alert" className="text-sm text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="h-12 w-full rounded-full bg-brand text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                >
                  {status === 'sending' ? 'Inscription…' : "Je m'inscris"}
                </button>
              </form>
              <button type="button" onClick={dismiss} className="mt-3 w-full text-center text-sm font-medium text-gray-500 hover:text-gray-800">
                Non merci
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
