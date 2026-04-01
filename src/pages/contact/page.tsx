import { useState } from 'react';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';

export default function ContactPage() {
   const [cartCount] = useState(3);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://example.com';

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contactez-nous - IKIGAÏ Market',
    description: 'Contactez IKIGAÏ Market pour toute question sur nos produits, nos livraisons ou nos services. Notre équipe est à votre écoute.',
    url: `${siteUrl}/contact`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'IKIGAÏ Market',
      url: siteUrl
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const form = e.target as HTMLFormElement;
    const formDataToSend = new FormData(form);
    
    try {
      const response = await fetch('https://readdy.ai/api/form/d5agb9vdcu97hjrn3ku0', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(formDataToSend as any).toString()
      });

      if (response.ok) {
        setSubmitStatus('success');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        setTimeout(() => setSubmitStatus('idle'), 3000);
      } else {
        setSubmitStatus('error');
        setTimeout(() => setSubmitStatus('idle'), 3000);
      }
    } catch {
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <>
      <SEOHead
        title="Contactez-nous - IKIGAÏ Market | Service client"
        description="Contactez IKIGAÏ Market pour toute question sur nos produits, nos livraisons ou nos services. Notre équipe est à votre disposition pour vous aider."
        keywords="contact, service client, aide, support, questions, IKIGAÏ Market"
        canonical={`${siteUrl}/contact`}
        schema={contactSchema}
      />
      
      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={cartCount} />

        <main className="pt-16 pb-44 sm:pt-20 sm:pb-44 lg:pt-24 lg:pb-20">
          <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="text-center mb-12 mt-8 sm:mt-12">
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-4">Contactez-nous</h1>
              <div className="h-12"></div>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Notre équipe est à votre disposition pour répondre à toutes vos questions
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
              <div className="bg-white rounded-xl shadow-md p-6 text-center">
                <div className="w-16 h-16 bg-orange-100 text-[#FF6B35] rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-phone-line text-3xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Téléphone</h3>
                <p className="text-gray-600 mb-2">Lun - Sam: 8h - 20h</p>
                <a href="tel:774543741" className="text-[#FF6B35] font-semibold hover:text-[#E55A24] cursor-pointer">
                  77 454 37 41
                </a>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 text-center">
                <div className="w-16 h-16 bg-orange-100 text-[#FF6B35] rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-mail-line text-3xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Email</h3>
                <p className="text-gray-600 mb-2">Réponse sous 24h</p>
                <a href="mailto:ikigaimarket01@gmail.com" className="text-[#FF6B35] font-semibold hover:text-[#E55A24] cursor-pointer break-all">
                  ikigaimarket01@gmail.com
                </a>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 text-center">
                <div className="w-16 h-16 bg-orange-100 text-[#FF6B35] rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-map-pin-line text-3xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Adresse</h3>
                <p className="text-gray-600 mb-2">Visitez notre magasin</p>
                <p className="text-[#FF6B35] font-semibold">
                  Guediawaye<br />Cité Serigne Saliou<br />Villa n°47
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-xl shadow-md p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Envoyez-nous un message</h2>
                
                {submitStatus === 'success' && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                    <i className="ri-checkbox-circle-line text-green-600 text-2xl"></i>
                    <p className="text-green-700 font-medium">Message envoyé avec succès !</p>
                  </div>
                )}

                {submitStatus === 'error' && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                    <i className="ri-error-warning-line text-red-600 text-2xl"></i>
                    <p className="text-red-700 font-medium">Erreur lors de l'envoi. Veuillez réessayer.</p>
                  </div>
                )}

                <form id="contact-form" onSubmit={handleSubmit} data-readdy-form className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                      placeholder="Votre nom"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                      placeholder="votre@email.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                      placeholder="77 454 37 41"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sujet *
                    </label>
                    <select
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35] cursor-pointer"
                    >
                      <option value="">Sélectionnez un sujet</option>
                      <option value="commande">Question sur une commande</option>
                      <option value="produit">Information produit</option>
                      <option value="livraison">Livraison</option>
                      <option value="reclamation">Réclamation</option>
                      <option value="autre">Autre</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message *
                    </label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={5}
                      maxLength={500}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35] resize-none"
                      placeholder="Décrivez votre demande..."
                    ></textarea>
                    <p className="text-xs text-gray-500 mt-1">{formData.message.length}/500 caractères</p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[#FF6B35] text-white py-3 rounded-lg hover:text-[#E55A24] transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i>
                        Envoi en cours...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-send-plane-line"></i>
                        Envoyer le message
                      </span>
                    )}
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <div className="w-full h-full min-h-96">
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3858.8!2d-17.370306!3d14.790972!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDQ3JzI3LjYiTiAxN8KwMjInMTkuMSJX!5e0!3m2!1sfr!2ssn!4v1234567890"
                    width="100%"
                    height="100%"
                    style={{ border: 0, minHeight: '600px' }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Notre localisation - Guediawaye Cité Serigne Saliou, Villa n°47"
                  ></iframe>
                </div>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
