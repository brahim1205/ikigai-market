import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';
import SEOHead from 'components/SEOHead';
import QuantityPicker from 'pages/product/components/QuantityPicker';
import { useCartStore } from 'store/useCartStore';
import { useAuthStore } from 'store/useAuthStore';
import { useWarningToast } from 'components/ui/Toast';
import { formatPrice, sizedImage } from 'lib/product';

export default function Cart() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const showWarningToast = useWarningToast();
  const [cartErrors, setCartErrors] = useState<Record<number, string>>({});
  const { items: cart, isLoading: loading, updateQuantity, removeItem, getSubtotal } = useCartStore();

  const subtotal = getSubtotal();
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const clearError = (productId: number) =>
    setCartErrors((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });

  const checkout = () => {
    if (!user) {
      showWarningToast('Connectez-vous pour passer commande');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  const changeQuantity = async (productId: number, quantity: number) => {
    clearError(productId);
    try {
      await updateQuantity(productId, quantity);
    } catch {
      setCartErrors((prev) => ({ ...prev, [productId]: 'La quantité n’a pas pu être modifiée. Réessayez.' }));
    }
  };

  const remove = async (productId: number) => {
    clearError(productId);
    try {
      await removeItem(productId);
    } catch {
      setCartErrors((prev) => ({ ...prev, [productId]: 'L’article n’a pas pu être retiré. Réessayez.' }));
    }
  };

  return (
    <>
      <SEOHead title="Mon panier - IKIGAÏ Market" description="Votre panier IKIGAÏ Market" />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <h1 className="text-3xl font-bold sm:text-4xl">Mon panier</h1>
        {cart.length > 0 && (
          <p className="mt-2 text-sm text-gray-500">
            {itemCount} article{itemCount > 1 ? 's' : ''}
          </p>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_24rem]" aria-busy="true">
            <div className="h-64 animate-pulse rounded-3xl bg-gray-100" />
            <div className="h-64 animate-pulse rounded-3xl bg-gray-100" />
          </div>
        ) : cart.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-gray-900/5">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gray-100">
              <ShoppingBag className="h-7 w-7 text-gray-400" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold">Votre panier est vide</h2>
            <p className="mt-1 text-sm text-gray-500">Parcourez les rayons pour faire vos courses.</p>
            <Link
              to="/catalog"
              className="mt-6 inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Voir le catalogue
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_24rem]">
            <section aria-label="Articles">
              <ul className="divide-y divide-gray-100 rounded-3xl bg-white px-4 ring-1 ring-gray-900/5 sm:px-6">
                {cart.map((item) => (
                  <li key={item.product_id} className="flex gap-4 py-5">
                    <Link to={`/product/${item.product_id}`} className="shrink-0">
                      {item.product_image ? (
                        <img
                          src={sizedImage(item.product_image, 200)}
                          alt=""
                          className="h-20 w-20 rounded-2xl object-cover sm:h-24 sm:w-24"
                        />
                      ) : (
                        <span className="block h-20 w-20 rounded-2xl bg-gray-100 sm:h-24 sm:w-24" />
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/product/${item.product_id}`}
                            className="line-clamp-2 font-semibold text-gray-900 hover:underline"
                          >
                            {item.product_name}
                          </Link>
                          <p className="mt-0.5 text-sm text-gray-500">
                            {formatPrice(Number(item.product_price))} / {item.product_unit}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.product_id)}
                          aria-label={`Retirer ${item.product_name} du panier`}
                          className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
                        >
                          <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                        <QuantityPicker
                          size="sm"
                          value={item.quantity}
                          max={99}
                          onChange={(q) => changeQuantity(item.product_id, q)}
                        />
                        <p className="font-bold text-gray-900">{formatPrice(Number(item.product_price) * item.quantity)}</p>
                      </div>

                      {cartErrors[item.product_id] && (
                        <p role="alert" className="mt-2 text-sm text-red-600">
                          {cartErrors[item.product_id]}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <Link
                to="/catalog"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Continuer mes courses
              </Link>
            </section>

            <aside aria-label="Récapitulatif" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold">Récapitulatif</h2>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-600">Sous-total</dt>
                  <dd className="font-medium text-gray-900">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Code promo</dt>
                  <dd className="text-gray-500">À saisir à l’étape suivante</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Livraison</dt>
                  <dd className="text-gray-500">Calculée à l’étape suivante</dd>
                </div>
                <div className="flex justify-between border-t border-gray-100 pt-4 text-base">
                  <dt className="font-semibold text-gray-900">Total</dt>
                  <dd className="text-xl font-bold text-gray-900">{formatPrice(subtotal)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={checkout}
                className="mt-6 h-12 w-full rounded-full bg-brand text-sm font-semibold text-white transition hover:bg-brand-hover active:scale-[0.99]"
              >
                Passer la commande
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Paiement sécurisé · Wave · Orange Money
              </p>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
