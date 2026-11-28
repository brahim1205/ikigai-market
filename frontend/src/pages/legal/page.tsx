import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import { DELIVERY_ZONES, MINIMUM_ORDER_AMOUNT } from '../checkout/deliveryZones';
import { formatPrice } from '../../lib/product';

const UPDATED = '28 novembre 2026';

const SECTIONS = [
  { id: 'boutique', title: '1. Qui sommes-nous' },
  { id: 'commandes', title: '2. Commandes et prix' },
  { id: 'paiement', title: '3. Paiement' },
  { id: 'livraison', title: '4. Livraison et retrait' },
  { id: 'produits', title: '5. Produits et réclamations' },
  { id: 'compte', title: '6. Votre compte' },
  { id: 'donnees', title: '7. Données personnelles' },
  { id: 'newsletter', title: '8. Newsletter' },
  { id: 'contact', title: '9. Nous contacter' },
];

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-12 scroll-mt-24 text-xl font-bold sm:text-2xl">
      {children}
    </h2>
  );
}

/** Conditions générales d'utilisation et de vente, et politique de confidentialité. */
export default function LegalPage() {
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';
  const fees = [...new Set(DELIVERY_ZONES.map((z) => z.fee))].sort((a, b) => a - b);

  return (
    <>
      <SEOHead
        title="Conditions générales et confidentialité - IKIGAÏ Market"
        description="Conditions d'utilisation, de vente et de livraison d'IKIGAÏ Market, et traitement de vos données personnelles."
        canonical={`${siteUrl}/conditions`}
      />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <div className="grid gap-10 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="Sommaire" className="hidden lg:block">
            <ul className="sticky top-24 space-y-1 text-sm">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-gray-900">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="max-w-2xl text-[15px] leading-7 text-gray-700 [&_li]:mt-1.5 [&_p]:mt-4 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
            <h1 className="text-3xl font-bold sm:text-4xl">Conditions générales et confidentialité</h1>
            <p className="text-sm text-gray-500">Dernière mise à jour : {UPDATED}</p>
            <p>
              Ces conditions s’appliquent à l’utilisation du site {siteUrl.replace(/^https?:\/\//, '')} et à toute commande passée sur IKIGAÏ Market. En
              créant un compte ou en passant commande, vous les acceptez.
            </p>

            <H2 id="boutique">1. Qui sommes-nous</H2>
            <p>
              IKIGAÏ Market est un supermarché en ligne situé Cité Serigne Saliou, villa n° 47, Guédiawaye (Dakar, Sénégal). Téléphone : +221 78 715 28 18.
              Email : ikigaimarket01@gmail.com.
            </p>

            <H2 id="commandes">2. Commandes et prix</H2>
            <ul>
              <li>Un compte client est nécessaire pour commander.</li>
              <li>Les prix sont indiqués en francs CFA (FCFA), par unité de vente (kilo, pièce, pack…), et peuvent évoluer. Le prix appliqué est celui affiché au moment de la commande.</li>
              <li>Le montant minimum de commande est de {formatPrice(MINIMUM_ORDER_AMOUNT)}.</li>
              <li>Les codes promo sont vérifiés au moment de la commande, selon leurs conditions (montant minimum, durée, nombre d’utilisations).</li>
              <li>Les produits sont proposés dans la limite des stocks. Un produit épuisé ne peut pas être commandé.</li>
              <li>Après validation, vous recevez un numéro de commande et pouvez suivre son statut depuis votre compte.</li>
            </ul>

            <H2 id="paiement">3. Paiement</H2>
            <ul>
              <li>Livraison à domicile : paiement en ligne par Orange Money ou Wave, via notre prestataire de paiement PayTech.</li>
              <li>Retrait en boutique : paiement sur place au moment du retrait.</li>
              <li>IKIGAÏ Market ne reçoit ni ne conserve vos identifiants de paiement mobile : ils sont saisis directement auprès de PayTech et de votre opérateur.</li>
            </ul>

            <H2 id="livraison">4. Livraison et retrait</H2>
            <ul>
              <li>Nous livrons à Dakar et dans ses environs, généralement sous 24 à 48 h après la commande.</li>
              <li>
                Les frais de livraison dépendent de la zone ({fees.map((f) => formatPrice(f)).join(', ')}) et sont affichés avant la validation de la
                commande.
              </li>
              <li>Le retrait en boutique, à Guédiawaye, est gratuit.</li>
              <li>Merci d’indiquer une adresse précise et un numéro joignable : le livreur peut vous appeler à son arrivée.</li>
            </ul>

            <H2 id="produits">5. Produits et réclamations</H2>
            <p>
              Les photos des produits sont indicatives : s’agissant de produits frais, l’aspect peut varier. Si un produit reçu est abîmé ou ne
              correspond pas à votre commande, contactez-nous dès réception (téléphone, WhatsApp ou email) en indiquant votre numéro de commande, afin
              que nous trouvions une solution ensemble.
            </p>

            <H2 id="compte">6. Votre compte</H2>
            <p>
              Votre numéro de téléphone sert d’identifiant. Gardez votre mot de passe confidentiel. En cas d’oubli, un code de vérification vous est
              envoyé par SMS (et par email si vous en avez renseigné un). Nous pouvons suspendre un compte en cas d’usage frauduleux.
            </p>

            <H2 id="donnees">7. Données personnelles</H2>
            <p>Nous collectons uniquement les données utiles à votre commande :</p>
            <ul>
              <li>votre nom, votre numéro de téléphone et, si vous le donnez, votre email ;</li>
              <li>vos adresses et instructions de livraison ;</li>
              <li>l’historique de vos commandes et les avis que vous publiez.</li>
            </ul>
            <p>Elles servent à traiter et livrer vos commandes, à vous contacter à leur sujet et, si vous l’avez demandé, à vous envoyer la newsletter.</p>
            <p>
              Elles ne sont ni vendues ni louées. Elles sont transmises seulement aux prestataires nécessaires au service : PayTech pour le paiement, Brevo
              pour l’envoi des emails et SMS, Cloudinary pour les images, et notre hébergeur. Votre panier et vos favoris sont enregistrés sur votre
              appareil.
            </p>
            <p>
              Conformément à la loi sénégalaise n° 2008-12 sur la protection des données à caractère personnel, vous pouvez demander l’accès, la
              rectification ou la suppression de vos données en nous contactant. Vous pouvez aussi saisir la Commission de protection des données
              personnelles (CDP).
            </p>

            <H2 id="newsletter">8. Newsletter</H2>
            <p>
              L’inscription à la newsletter est facultative. Chaque email contient un lien « Se désinscrire » qui vous retire de la liste en un clic.
            </p>

            <H2 id="contact">9. Nous contacter</H2>
            <p>
              Pour toute question sur ces conditions ou sur vos données : +221 78 715 28 18, ikigaimarket01@gmail.com, ou par la{' '}
              <a href="/contact" className="font-medium text-gray-900 underline underline-offset-2">
                page Contact
              </a>
              .
            </p>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
