import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X, Phone, MapPin } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { usePublicProducts } from '../hooks/useCatalog';
import { categoryLabel, productImage, sizedImage, type PublicProduct } from '../lib/product';
import LanguageSwitcher from './LanguageSwitcher';

interface CommonNavbarProps {
  /** Conservé pour compatibilité : le compteur est lu directement dans le store. */
  cartItemsCount?: number;
}

const NAV_LINKS = [
  { to: '/catalog', label: 'Catalogue' },
  { to: '/promotions', label: 'Promotions' },
  { to: '/contact', label: 'Contact' },
];

function CountBadge({ value }: { value: number }) {
  if (value <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
      {value > 99 ? '99+' : value}
    </span>
  );
}

/** Recherche avec suggestions, filtrées localement sur le catalogue déjà chargé. */
function SearchBox({ className = '', onDone }: { className?: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const listId = useId();
  const { data: products = [] } = usePublicProducts();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const suggestions: PublicProduct[] =
    q.length >= 2
      ? products
          .filter((p) => p.name.toLowerCase().includes(q) || categoryLabel(p).toLowerCase().includes(q))
          .slice(0, 6)
      : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q) return;
    navigate(`/catalog?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    onDone?.();
  };

  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`}>
      <label htmlFor={`${listId}-input`} className="sr-only">
        Rechercher un produit
      </label>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400" aria-hidden="true" />
      <input
        id={`${listId}-input`}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Rechercher un produit…"
        autoComplete="off"
        aria-controls={listId}
        aria-expanded={open && suggestions.length > 0}
        className="h-11 w-full rounded-full border-0 bg-gray-100 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-500 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-white p-1.5 shadow-pop ring-1 ring-gray-900/5"
        >
          {suggestions.map((p) => (
            <li key={p.id}>
              <Link
                to={`/product/${p.id}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                  onDone?.();
                }}
                className="flex items-center gap-3 rounded-xl p-2 hover:bg-gray-50"
              >
                {productImage(p) ? (
                  <img src={sizedImage(productImage(p), 96)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                ) : (
                  <span className="h-10 w-10 rounded-lg bg-gray-100" />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-gray-900">{p.name}</span>
                  <span className="block text-xs text-gray-500">{categoryLabel(p)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export default function CommonNavbar(_props: CommonNavbarProps) {
  const cartCount = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openDrawer = () => drawerRef.current?.showModal();
  const closeDrawer = () => drawerRef.current?.close();

  const iconLink =
    'relative grid h-10 w-10 place-items-center rounded-full text-gray-700 transition hover:bg-gray-100 hover:text-gray-900';

  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-pop"
      >
        Aller au contenu
      </a>

      <header
        className={`sticky top-0 z-40 bg-white/90 backdrop-blur-md transition-shadow ${
          scrolled ? 'shadow-[0_1px_0_rgb(28_25_23/0.08)]' : ''
        }`}
      >
        <div className="site-container flex h-16 items-center gap-3 lg:h-[72px] lg:gap-8">
          <button
            type="button"
            onClick={openDrawer}
            className={`${iconLink} -ml-2 lg:hidden`}
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-[22px] w-[22px]" aria-hidden="true" />
          </button>

          <Link to="/" className="shrink-0" aria-label="IKIGAÏ Market, accueil">
            <img src="/logo.png" alt="IKIGAÏ Market" width={239} height={96} className="h-9 w-auto lg:h-10" />
          </Link>

          <nav aria-label="Navigation principale" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    className={({ isActive }) =>
                      `rounded-full px-3.5 py-2 text-sm font-medium transition ${
                        isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:text-gray-900'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <SearchBox className="hidden flex-1 md:block lg:max-w-md lg:ml-auto" />

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <Link to="/account" className={`${iconLink} hidden sm:grid`} aria-label="Mon compte">
              <User className="h-[22px] w-[22px]" aria-hidden="true" />
            </Link>
            <Link to="/wishlist" className={iconLink} aria-label={`Favoris (${wishlistCount})`}>
              <Heart className="h-[22px] w-[22px]" aria-hidden="true" />
              <CountBadge value={wishlistCount} />
            </Link>
            <Link to="/cart" className={iconLink} aria-label={`Panier (${cartCount} article${cartCount > 1 ? 's' : ''})`}>
              <ShoppingBag className="h-[22px] w-[22px]" aria-hidden="true" />
              <CountBadge value={cartCount} />
            </Link>
          </div>
        </div>

        <div className="site-container pb-3 md:hidden">
          <SearchBox />
        </div>
      </header>

      {/* Menu mobile : <dialog> natif (focus piégé, fermeture avec Échap) */}
      <dialog
        ref={drawerRef}
        aria-label="Menu"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
        className="m-0 h-full max-h-none w-[min(20rem,85vw)] max-w-none bg-white p-0 shadow-pop backdrop:bg-gray-900/40 backdrop:backdrop-blur-sm open:animate-slide-in-left"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <img src="/logo.png" alt="IKIGAÏ Market" className="h-8 w-auto" />
            <button type="button" onClick={closeDrawer} className={iconLink} aria-label="Fermer le menu">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Navigation mobile" className="flex-1 overflow-y-auto px-3 py-4">
            <ul className="space-y-1">
              {[{ to: '/', label: 'Accueil' }, ...NAV_LINKS, { to: '/wishlist', label: 'Favoris' }, { to: '/account', label: 'Mon compte' }].map(
                (link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      end={link.to === '/'}
                      onClick={closeDrawer}
                      className={({ isActive }) =>
                        `block rounded-xl px-4 py-3 text-[15px] font-medium ${
                          isActive ? 'bg-brand-50 text-brand-700' : 'text-gray-800 hover:bg-gray-50'
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  </li>
                )
              )}
            </ul>
          </nav>
          <div className="space-y-3 border-t border-gray-100 px-5 py-5 text-sm text-gray-600">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              Guédiawaye, Cité Serigne Saliou
            </p>
            <a href="tel:+221787152818" className="flex items-center gap-2.5 hover:text-gray-900">
              <Phone className="h-4 w-4 text-gray-400" aria-hidden="true" />
              +221 78 715 28 18
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      </dialog>
    </>
  );
}
