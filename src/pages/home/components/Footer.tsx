
import { MapPin, Phone, Mail, Clock, Facebook, Instagram, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-orange-500 to-orange-600 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* À propos */}
          <div>
            <h3 className="text-lg font-bold mb-4">À propos</h3>
            <p className="text-white/90 text-sm leading-relaxed mb-3">
              IKIGAÏ Market, votre supermarché en ligne à Guediawaye Cité Serigne Saliou.
              Produits frais et de qualité livrés chez vous.
            </p>
            <div className="flex items-start gap-2 text-sm text-white/90">
              <MapPin className="text-lg mt-0.5 flex-shrink-0" />
              <span>Guediawaye Cité Serigne Saliou, Villa n°47, Dakar, Sénégal</span>
            </div>
          </div>

          {/* Liens rapides */}
          <div>
            <h3 className="text-lg font-bold mb-4">Liens rapides</h3>
            <ul className="space-y-2">
              <li>
                <a href="/" className="text-white/90 hover:text-white transition-colors text-sm cursor-pointer">
                  Accueil
                </a>
              </li>
              <li>
                <a href="/promotions" className="text-white/90 hover:text-white transition-colors text-sm cursor-pointer">
                  Promotions
                </a>
              </li>
              <li>
                <a href="/wishlist" className="text-white/90 hover:text-white transition-colors text-sm cursor-pointer">
                  Favoris
                </a>
              </li>
              <li>
                <a href="/contact" className="text-white/90 hover:text-white transition-colors text-sm cursor-pointer">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Service client */}
          <div>
            <h3 className="text-lg font-bold mb-4">Service client</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm text-white/90">
                <Phone className="text-lg" />
                <span>774 54 37 41</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-white/90">
                <Mail className="text-lg" />
                <span>ikigaimarket01@gmail.com</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-white/90">
                <Clock className="text-lg" />
                <span>Lun-Sam: 8h-20h</span>
              </li>
            </ul>
          </div>

          {/* Réseaux sociaux */}
          <div>
            <h3 className="text-lg font-bold mb-4">Suivez-nous</h3>
            <div className="flex gap-3 mb-4">
              <a
                href="https://www.facebook.com/profile.php?id=61585606950069"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Facebook"
              >
                <Facebook className="text-xl" />
              </a>
              <a
                href="https://www.instagram.com/ikigai_market01/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Instagram"
              >
                <Instagram className="text-xl" />
              </a>
              <a
                href="https://www.tiktok.com/@ikigai_market"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                aria-label="TikTok"
              >
                <i className="ri-tiktok-line text-xl"></i>
              </a>
              <a
                href="https://wa.me/221774543741"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                aria-label="WhatsApp"
              >
                <i className="ri-whatsapp-line text-xl"></i>
              </a>
            </div>
            <p className="text-sm text-white/90">
              Restez informé de nos dernières offres et nouveautés !
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-white/20 pt-6 text-center">
          <p className="text-sm text-white/90">
            © 2025 IKIGAÏ Market. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
