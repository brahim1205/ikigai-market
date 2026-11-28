import { FormEvent, useState } from 'react';
import { Check } from 'lucide-react';
import { useAuthStore } from '../../../store/useAuthStore';
import { ApiError, apiRequest } from '../../../lib/apiClient';

const SUBSCRIBED_KEY = 'ikigai-newsletter-popup-subscribed-email';

/** Inscription à la newsletter, intégrée en bas de l'accueil (plus de fenêtre surgissante). */
export default function Newsletter() {
  const user = useAuthStore((s) => s.user);
  const [email, setEmail] = useState(user?.email ?? '');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>(() =>
    typeof localStorage !== 'undefined' && localStorage.getItem(SUBSCRIBED_KEY) ? 'done' : 'idle'
  );
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    setStatus('sending');
    setError('');
    try {
      await apiRequest('/newsletter/subscribe', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: normalized, source: 'home_section' }),
      });
      localStorage.setItem(SUBSCRIBED_KEY, normalized);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setError(
        err instanceof ApiError && err.message
          ? err.message
          : "L'inscription n'a pas pu être enregistrée. Réessayez dans un instant."
      );
    }
  };

  return (
    <section aria-labelledby="newsletter-title" className="mt-12 sm:mt-16">
      <div className="flex flex-col gap-6 rounded-3xl bg-gray-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-14">
        <div className="max-w-lg">
          <h2 id="newsletter-title" className="text-2xl font-bold text-white sm:text-3xl">
            Les bonnes affaires, en premier
          </h2>
          <p className="mt-2 text-sm text-gray-300 sm:text-base">
            Promotions, arrivages et nouveautés : un email de temps en temps, jamais plus.
          </p>
        </div>

        {status === 'done' ? (
          <p className="flex items-center gap-2 text-sm font-medium text-white" role="status">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand">
              <Check className="h-4 w-4" aria-hidden="true" />
            </span>
            Vous êtes inscrit à la newsletter.
          </p>
        ) : (
          <form onSubmit={submit} className="w-full max-w-md" noValidate={false}>
            <label htmlFor="newsletter-email" className="sr-only">
              Adresse email
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="newsletter-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                aria-describedby={error ? 'newsletter-error' : undefined}
                className="h-12 flex-1 rounded-full border-0 bg-white/10 px-5 text-sm text-white placeholder:text-gray-400 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button
                type="submit"
                disabled={status === 'sending'}
                className="h-12 rounded-full bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover focus-visible:outline-white disabled:opacity-70"
              >
                {status === 'sending' ? 'Inscription…' : "Je m'inscris"}
              </button>
            </div>
            {error && (
              <p id="newsletter-error" role="alert" className="mt-2 text-sm text-red-300">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
