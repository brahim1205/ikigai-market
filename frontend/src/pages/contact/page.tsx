import { useState } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';
import { ActionButton, Field, Select, TextArea, TextInput } from 'components/ui/Form';

const PHONE = '221787152818';
const EMAIL = 'ikigaimarket01@gmail.com';

const SUBJECTS = ['Question sur une commande', 'Information produit', 'Livraison', 'Réclamation', 'Autre'];

const CHANNELS = [
  { icon: Phone, title: 'Téléphone', value: '+221 78 715 28 18', href: `tel:+${PHONE}` },
  { icon: Mail, title: 'Email', value: EMAIL, href: `mailto:${EMAIL}` },
  { icon: Clock, title: 'Horaires', value: 'Du lundi au samedi, 8 h – 20 h' },
  { icon: MapPin, title: 'Adresse', value: 'Cité Serigne Saliou, villa n° 47, Guédiawaye' },
];

/**
 * Le message est préparé ici puis ouvert dans WhatsApp (ou dans la messagerie email) :
 * il arrive directement à la boutique, sans passer par un service tiers.
 */
export default function ContactPage() {
  const [form, setForm] = useState({ name: '', subject: SUBJECTS[0], message: '' });
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const composed = `Bonjour IKIGAÏ Market,\n\n${form.message.trim()}\n\n${form.name.trim()}`;

  const sendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `*${form.subject}*\n\n${composed}`;
    window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const emailHref = `mailto:${EMAIL}?subject=${encodeURIComponent(form.subject)}&body=${encodeURIComponent(composed)}`;

  return (
    <>
      <SEOHead
        title="Contact - IKIGAÏ Market"
        description="Une question sur une commande, un produit ou une livraison ? Contactez IKIGAÏ Market par WhatsApp, téléphone ou email."
        canonical={`${siteUrl}/contact`}
        schema={{ '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Contact - IKIGAÏ Market', url: `${siteUrl}/contact` }}
      />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <header className="max-w-2xl">
          <h1 className="text-3xl font-bold sm:text-4xl">Nous contacter</h1>
          <p className="mt-2 text-gray-500">Une question sur une commande, un produit ou une livraison ? Nous répondons du lundi au samedi.</p>
        </header>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-6">
            <ul className="divide-y divide-gray-100 rounded-3xl bg-white ring-1 ring-gray-900/5">
              {CHANNELS.map(({ icon: Icon, title, value, href }) => (
                <li key={title} className="flex items-center gap-4 px-5 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-500">{title}</p>
                    {href ? (
                      <a href={href} className="break-words font-medium text-gray-900 hover:underline">
                        {value}
                      </a>
                    ) : (
                      <p className="font-medium text-gray-900">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="overflow-hidden rounded-3xl ring-1 ring-gray-900/5">
              <iframe
                src="https://www.google.com/maps?q=14.790972,-17.370306&z=16&output=embed"
                title="Plan d'accès : Cité Serigne Saliou, Guédiawaye"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-72 w-full border-0 lg:h-80"
              />
            </div>
          </div>

          <section aria-labelledby="message-title" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 sm:p-8">
            <h2 id="message-title" className="text-xl font-bold">
              Écrire un message
            </h2>
            <p className="mt-1 text-sm text-gray-500">Votre message s’ouvre dans WhatsApp, prêt à être envoyé.</p>

            <form onSubmit={sendWhatsApp} className="mt-6 space-y-5">
              <Field label="Votre nom">
                {(ids) => <TextInput {...ids} name="name" autoComplete="name" value={form.name} onChange={set} required />}
              </Field>
              <Field label="Sujet">
                {(ids) => (
                  <Select {...ids} name="subject" value={form.subject} onChange={set}>
                    {SUBJECTS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Message" hint={`${form.message.length}/500`}>
                {(ids) => (
                  <TextArea {...ids} name="message" rows={6} maxLength={500} value={form.message} onChange={set} required placeholder="Numéro de commande, produit concerné, question…" />
                )}
              </Field>
              <ActionButton type="submit" className="bg-whatsapp hover:bg-whatsapp-hover">
                <i className="ri-whatsapp-line text-lg" aria-hidden="true" />
                Envoyer sur WhatsApp
              </ActionButton>
              <p className="text-center text-sm text-gray-500">
                ou{' '}
                <a href={emailHref} className="font-semibold text-gray-900 underline-offset-4 hover:underline">
                  par email
                </a>
              </p>
            </form>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
