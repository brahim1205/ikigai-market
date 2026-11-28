import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { useAuthStore } from '../../../store/useAuthStore';
import { usePopup } from '../../../hooks/usePopup';
import { ApiError, apiRequest } from '../../../lib/apiClient';
import image1 from '../../../assets/images/image1.png';

const SUBSCRIBED_KEY = 'ikigai-newsletter-popup-subscribed-email';
const MIN_TRIGGER_DELAY_MS = 4000;

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function NewsletterPopup() {
  const { user } = useAuthStore();
  const { showSuccess, showError } = usePopup();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const defaultEmail = useMemo(() => user?.email || '', [user?.email]);

  useEffect(() => {
    setEmail(defaultEmail);
  }, [defaultEmail]);

  useEffect(() => {
    if (import.meta.env.DEV) {
      const timer = window.setTimeout(() => {
        setIsOpen(true);
      }, 800);

      return () => window.clearTimeout(timer);
    }

    const subscribedEmail = localStorage.getItem(SUBSCRIBED_KEY);

    if (subscribedEmail) {
      return;
    }

    let hasTriggered = false;
    const pageLoadedAt = Date.now();

    const openPopup = () => {
      if (hasTriggered) {
        return;
      }
      if (Date.now() - pageLoadedAt < MIN_TRIGGER_DELAY_MS) {
        return;
      }
      hasTriggered = true;
      setIsOpen(true);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mouseout', handleMouseLeave);
    };

    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const documentHeight = document.documentElement.scrollHeight - window.innerHeight;

      if (documentHeight <= 0) {
        return;
      }

      const scrollRatio = scrollTop / documentHeight;
      if (scrollRatio >= 0.3) {
        openPopup();
      }
    };

    const handleMouseLeave = (event: MouseEvent) => {
      if (event.clientY <= 10) {
        openPopup();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mouseout', handleMouseLeave);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mouseout', handleMouseLeave);
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      showError('Email requis', 'Veuillez saisir votre adresse email.');
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      showError('Email invalide', 'Veuillez saisir une adresse email valide.');
      return;
    }

    try {
      setSubmitting(true);
      await apiRequest('/newsletter/subscribe', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          email: normalizedEmail,
          source: 'home_popup',
        }),
      });
      localStorage.setItem(SUBSCRIBED_KEY, normalizedEmail);
      setIsOpen(false);
      showSuccess(
        'Inscription enregistrée',
        'Vous recevrez désormais nos offres, promotions et nouveautés par email.'
      );
    } catch (error) {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : "L'abonnement à la newsletter n'a pas pu être enregistré. Veuillez réessayer.";

      showError(
        'Inscription impossible',
        message
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="full">
      <div className="rounded-2xl bg-white">
        <div className="grid gap-3 sm:grid-cols-[0.82fr_1.18fr] sm:p-1">
          <div className="overflow-hidden rounded-2xl bg-[#fffaf5]">
            <img
              src={image1}
              alt="Newsletter IKIGAÏ Market"
              className="h-full min-h-[180px] w-full object-cover object-center"
            />
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-4.5">
            <div className="mb-3">
              <p className="text-lg font-semibold text-gray-900">Abonnez-vous maintenant</p>
              <p className="mt-1 text-sm leading-5 text-gray-500">
                Saisissez votre email pour recevoir les offres IKIGAÏ Market.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="newsletter-email" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Adresse email
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="exemple@email.com"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-[#FE7C04] focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FE7C04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#E56D03] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <i className="ri-send-plane-line"></i>
                {submitting ? 'Enregistrement...' : "S'abonner à la newsletter"}
              </button>
            </form>

            <button
              type="button"
              onClick={handleClose}
              className="mt-2 w-full text-center text-sm font-medium text-gray-500 transition hover:text-gray-700"
            >
              Non merci, fermer
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
