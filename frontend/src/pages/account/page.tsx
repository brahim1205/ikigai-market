import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';

export default function AccountPage() {
  const API_BASE =
    import.meta.env.VITE_API_BASE_URL || 'https://api.ikigaimarketsn.com/api/v1';
  const { user, signOut, loading: authLoading, initialized } = useAuthStore();
  const { showInfo, showError } = usePopup();
  const navigate = useNavigate();
  const [cartItemsCount] = useState(0);
  const [activeTab, setActiveTab] = useState('profile');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Sénégal'
  });

  // Rediriger si non connecté
  useEffect(() => {
    // Essayez d'abord de récupérer l'utilisateur depuis le store, sinon depuis localStorage
    let currentUser = user;
    
    // Si user est null mais que initialized est false, attendre un peu
    if (!currentUser && !initialized) {
      return; // Attendre que l'initialisation soit terminée
    }
    
    // Si user est null, essayer depuis localStorage
    if (!currentUser) {
      try {
        const storedAuth = localStorage.getItem('auth-storage');
        if (storedAuth) {
          const parsed = JSON.parse(storedAuth);
          if (parsed.state?.user) {
            // Restaurer l'utilisateur depuis localStorage
            useAuthStore.getState().setUser(parsed.state.user);
            useAuthStore.getState().setTokens(parsed.state.accessToken, parsed.state.refreshToken);
            currentUser = parsed.state.user;
          }
        }
      } catch (e) {
        console.error('Error restoring user from localStorage:', e);
      }
    }
    
    if (initialized && !currentUser) {
      navigate('/login');
    }
  }, [user, initialized, navigate]);

  const loadProfile = useCallback(async () => {
    if (!user) return;

    try {
      // TODO: Implement profile loading from backend API
      // For now, populate from user data
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      const [firstName, ...lastNameParts] = fullName.split(' ');

      setProfileData({
        firstName: firstName || '',
        lastName: lastNameParts.join(' ') || '',
        email: user.email || '',
        phone: user.phone || '',
        address: '',
        city: '',
        postalCode: '',
        country: 'France'
      });
    } catch (err) {
      // Error silently ignored;
    }
  }, [user]);

  // Charger le profil utilisateur
  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadOrders = useCallback(async () => {
    if (!user) return;

    setOrdersLoading(true);
    try {
      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      const response = await fetch(`${API_BASE}/orders/my-orders`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des commandes');
      }

      const data = await response.json();
      setOrders(data.data || []);
    } catch (error) {
      // Error silently ignored;
    } finally {
      setOrdersLoading(false);
    }
  }, [user, API_BASE]);

  // Charger les commandes quand on va sur l'onglet orders
  useEffect(() => {
    if (activeTab === 'orders' && user) {
      loadOrders();
    }
  }, [activeTab, user, loadOrders]);

  const loadReviews = useCallback(async () => {
    if (!user) return;

    setReviewsLoading(true);
    try {
      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      const response = await fetch(`${API_BASE}/client/reviews`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des avis');
      }

      const data = await response.json();
      setReviews(data.data || []);
    } catch (error) {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [user, API_BASE]);

  useEffect(() => {
    if (activeTab === 'reviews' && user) {
      loadReviews();
    }
  }, [activeTab, user, loadReviews]);

  const handleDeleteReview = async (reviewId: string) => {
    const confirmed = window.confirm('Voulez-vous vraiment supprimer cet avis ?');
    if (!confirmed) return;

    try {
      setDeletingReviewId(reviewId);
      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      const response = await fetch(`${API_BASE}/client/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la suppression de l'avis");
      }

      setReviews((prev) => prev.filter((review) => review.id !== reviewId));
      showInfo('Succès', 'Votre avis a été supprimé.');
    } catch (error) {
      showError('Erreur', "Impossible de supprimer l'avis.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const favorites = [
    {
      id: 1,
      name: 'Tomates Fraîches Bio',
      price: 2.99,
      unit: 'kg',
      image: 'https://readdy.ai/api/search-image?query=fresh%20red%20tomatoes%20organic%20vegetables%20clean%20simple%20white%20background%20professional%20food%20photography%20vibrant%20colors%20healthy%20produce%20appetizing&width=300&height=300&seq=fav1&orientation=squarish'
    },
    {
      id: 2,
      name: 'Fromage Camembert AOP',
      price: 3.49,
      unit: 'pièce',
      image: 'https://readdy.ai/api/search-image?query=camembert%20cheese%20french%20dairy%20product%20clean%20white%20background%20professional%20food%20photography%20gourmet%20artisan%20cheese&width=300&height=300&seq=fav2&orientation=squarish'
    },
    {
      id: 3,
      name: 'Pain de Campagne',
      price: 1.99,
      unit: 'pièce',
      image: 'https://readdy.ai/api/search-image?query=rustic%20country%20bread%20artisan%20bakery%20loaf%20clean%20white%20background%20professional%20food%20photography%20golden%20crust%20fresh%20baked&width=300&height=300&seq=fav3&orientation=squarish'
    },
    {
      id: 4,
      name: 'Saumon Atlantique Frais',
      price: 15.99,
      unit: 'kg',
      image: 'https://readdy.ai/api/search-image?query=fresh%20atlantic%20salmon%20fillet%20seafood%20clean%20white%20background%20professional%20food%20photography%20premium%20quality%20fish&width=300&height=300&seq=fav4&orientation=squarish'
    }
  ];

  const handleInputChange = (field: string, value: string) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setLoading(true);
    try {
      showInfo('Information', 'Fonctionnalité de mise à jour du profil en cours de développement');
    } catch (err: any) {
      showError('Erreur', 'Une erreur est survenue lors de la mise à jour du profil');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      setShowLogoutModal(false);
      navigate('/');
    } catch (err) {
      // Error silently ignored;
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <SEOHead
        title="Mon Compte - Épicerie en ligne"
        description="Gérez votre compte et vos commandes"
        keywords="compte, profil, commandes, historique"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={cartItemsCount} />

        <main className="pt-16 sm:pt-20 lg:pt-24 pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Mon Compte</h1>
              <p className="text-gray-600">Gérez vos informations personnelles et vos commandes</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1">
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex flex-col items-center mb-6">
                    <div className="w-24 h-24 bg-[#FEF1E1] rounded-full flex items-center justify-center mb-4">
                      <i className="ri-user-line text-4xl text-[#FE7C04]"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">{profileData.firstName} {profileData.lastName}</h3>
                    <p className="text-sm text-gray-500">{profileData.email}</p>
                  </div>

                  <nav className="space-y-2">
                    <button
                      onClick={() => setActiveTab('profile')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'profile' ? 'bg-[#FEF1E1] text-[#FE7C04]' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <i className="ri-user-settings-line text-xl"></i>
                      <span className="font-medium">Profil</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'orders' ? 'bg-[#FEF1E1] text-[#FE7C04]' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <i className="ri-shopping-bag-line text-xl"></i>
                      <span className="font-medium">Mes Commandes</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('favorites')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'favorites' ? 'bg-[#FEF1E1] text-[#FE7C04]' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <i className="ri-heart-line text-xl"></i>
                      <span className="font-medium">Favoris</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('reviews')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'reviews' ? 'bg-[#FEF1E1] text-[#FE7C04]' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <i className="ri-chat-quote-line text-xl"></i>
                      <span className="font-medium">Mes avis</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('security')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                        activeTab === 'security' ? 'bg-[#FEF1E1] text-[#FE7C04]' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <i className="ri-lock-line text-xl"></i>
                      <span className="font-medium">Sécurité</span>
                    </button>
                  </nav>

                  <button 
                    onClick={() => setShowLogoutModal(true)}
                    className="w-full mt-6 flex items-center justify-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer">
                    <i className="ri-logout-box-line text-xl"></i>
                    <span className="font-medium">Déconnexion</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-3">
                {activeTab === 'profile' && (
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Informations Personnelles</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                        <input
                          type="text"
                          value={profileData.firstName}
                          onChange={(e) => handleInputChange('firstName', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                        <input
                          type="text"
                          value={profileData.lastName}
                          onChange={(e) => handleInputChange('lastName', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                        <input
                          type="email"
                          value={profileData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          disabled
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Adresse</label>
                        <input
                          type="text"
                          value={profileData.address}
                          onChange={(e) => handleInputChange('address', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Ville</label>
                        <input
                          type="text"
                          value={profileData.city}
                          onChange={(e) => handleInputChange('city', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Code Postal</label>
                        <input
                          type="text"
                          value={profileData.postalCode}
                          onChange={(e) => handleInputChange('postalCode', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleSaveProfile}
                      disabled={loading}
                      className="mt-6 px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <i className="ri-loader-4-line animate-spin"></i>
                          Enregistrement...
                        </span>
                      ) : (
                        <>
                          <i className="ri-save-line mr-2"></i>
                          Enregistrer les modifications
                        </>
                      )}
                    </button>
                  </div>
                )}

                {activeTab === 'orders' && (
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes Commandes</h2>

                    {ordersLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04]"></div>
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="text-center py-12">
                        <i className="ri-shopping-bag-line text-6xl text-gray-300 mb-4"></i>
                        <h3 className="text-lg font-medium text-gray-600 mb-2">Aucune commande trouvée</h3>
                        <p className="text-gray-500 mb-6">Vous n'avez pas encore passé de commande</p>
                        <button
                          onClick={() => navigate('/catalog')}
                          className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer"
                        >
                          Commencer mes achats
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {orders.map((order: any) => {
                          const getStatusColor = (status: string) => {
                            switch (status) {
                              case 'delivered':
                                return 'text-green-600 bg-green-100';
                              case 'shipped':
                                return 'text-blue-600 bg-blue-100';
                              case 'processing':
                                return 'text-yellow-600 bg-yellow-100';
                              case 'pending':
                                return 'text-orange-600 bg-orange-100';
                              case 'cancelled':
                                return 'text-red-600 bg-red-100';
                              default:
                                return 'text-gray-600 bg-gray-100';
                            }
                          };

                          const getStatusLabel = (status: string) => {
                            switch (status) {
                              case 'delivered':
                                return 'Livrée';
                              case 'shipped':
                                return 'Expédiée';
                              case 'processing':
                                return 'En traitement';
                              case 'pending':
                                return 'En attente';
                              case 'cancelled':
                                return 'Annulée';
                              default:
                                return status;
                            }
                          };

                          return (
                            <div key={order.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h3 className="text-base font-semibold text-gray-800">{order.id}</h3>
                                  <p className="text-sm text-gray-500">
                                    {new Date(order.created_at).toLocaleDateString('fr-FR', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </p>
                                </div>
                                <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                                  {getStatusLabel(order.status)}
                                </span>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-6 text-sm text-gray-600">
                                  <span><strong>{order.order_items?.length || 0}</strong> articles</span>
                                  <span className="text-lg font-bold text-[#FE7C04]">{order.total.toLocaleString()} CFA</span>
                                </div>
                                <button
                                  onClick={() => navigate(`/order-details/${order.id}`)}
                                  className="px-4 py-2 text-[#FE7C04] border border-[#FE7C04] rounded-lg hover:bg-[#FEF1E1] transition-colors cursor-pointer whitespace-nowrap text-sm font-medium"
                                >
                                  Voir les détails
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes avis</h2>

                    {reviewsLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04]"></div>
                      </div>
                    ) : reviews.length === 0 ? (
                      <div className="text-center py-12">
                        <i className="ri-chat-quote-line text-6xl text-gray-300 mb-4"></i>
                        <h3 className="text-lg font-medium text-gray-600 mb-2">Aucun avis publié</h3>
                        <p className="text-gray-500 mb-6">Vos avis sur les produits apparaîtront ici.</p>
                        <button
                          onClick={() => navigate('/catalog')}
                          className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer"
                        >
                          Voir les produits
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <article key={review.id} className="border border-gray-100 rounded-2xl p-5 bg-gray-50">
                            <div className="flex items-start justify-between gap-4 mb-3">
                              <div className="flex items-center gap-3">
                                {review.product?.image ? (
                                  <img
                                    src={review.product.image}
                                    alt={review.product.name}
                                    className="w-14 h-14 rounded-xl object-cover"
                                  />
                                ) : (
                                  <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center text-gray-400">
                                    <i className="ri-image-line text-xl"></i>
                                  </div>
                                )}
                                <div>
                                  <a
                                    href={`/product/${review.product?.id}`}
                                    className="font-semibold text-gray-800 hover:text-[#FE7C04]"
                                  >
                                    {review.product?.name || 'Produit'}
                                  </a>
                                  <p className="text-xs text-gray-500">
                                    {review.created_at
                                      ? new Date(review.created_at).toLocaleDateString('fr-FR')
                                      : 'Avis récent'}
                                    {review.is_verified ? ' • Achat vérifié' : ''}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                {Array.from({ length: 5 }).map((_, index) => (
                                  <i
                                    key={index}
                                    className={`${index < review.rating ? 'ri-star-fill text-yellow-400' : 'ri-star-line text-gray-300'} text-base`}
                                  ></i>
                                ))}
                              </div>
                            </div>

                            {review.title ? (
                              <h3 className="text-sm font-semibold text-[#FE7C04] mb-2">
                                {review.title}
                              </h3>
                            ) : null}
                            <p className="text-gray-700 leading-relaxed text-sm sm:text-base">
                              {review.comment || 'Aucun commentaire.'}
                            </p>

                            <div className="mt-4 flex items-center justify-end gap-3">
                              <a
                                href={`/product/${review.product?.id}`}
                                className="px-4 py-2 border border-[#FE7C04] text-[#FE7C04] rounded-lg hover:bg-[#FEF1E1] transition-colors text-sm font-medium"
                              >
                                Voir le produit
                              </a>
                              <button
                                onClick={() => handleDeleteReview(review.id)}
                                disabled={deletingReviewId === review.id}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                {deletingReviewId === review.id ? 'Suppression...' : 'Supprimer'}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'favorites' && (
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes Favoris</h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {favorites.map((product) => (
                        <div key={product.id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow group">
                          <div className="relative w-full h-48">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                            />
                            <button className="absolute top-3 right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-red-50 transition-colors cursor-pointer">
                              <i className="ri-heart-fill text-xl text-red-500"></i>
                            </button>
                          </div>
                          
                          <div className="p-4">
                            <h3 className="text-sm font-semibold text-gray-800 mb-2 line-clamp-2">
                              {product.name}
                            </h3>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-lg font-bold text-[#FE7C04]">
                                {product.price.toFixed(2)}€
                              </span>
                              <span className="text-xs text-gray-500">/ {product.unit}</span>
                            </div>
                            <button className="w-full bg-[#FE7C04] text-white py-2 rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap text-sm">
                              <i className="ri-shopping-cart-line mr-1"></i>
                              Ajouter au panier
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Sécurité</h2>
                    
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-base font-semibold text-gray-800 mb-4">Changer le mot de passe</h3>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe actuel</label>
                            <input
                              type="password"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                              placeholder="••••••••"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Nouveau mot de passe</label>
                            <input
                              type="password"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                              placeholder="••••••••"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Confirmer le nouveau mot de passe</label>
                            <input
                              type="password"
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                              placeholder="••••••••"
                            />
                          </div>
                          <button className="px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap">
                            Mettre à jour le mot de passe
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 pt-6">
                        <h3 className="text-base font-semibold text-gray-800 mb-4">Authentification à deux facteurs</h3>
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium text-gray-800">Activer l'authentification à deux facteurs</p>
                            <p className="text-xs text-gray-500 mt-1">Ajoutez une couche de sécurité supplémentaire à votre compte</p>
                          </div>
                          <button className="px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors cursor-pointer whitespace-nowrap text-sm font-medium">
                            Activer
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Modal de confirmation de déconnexion */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
            <div className="flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mx-auto mb-4">
              <i className="ri-logout-box-line text-3xl text-red-600"></i>
            </div>
            
            <h3 className="text-xl font-bold text-gray-800 text-center mb-2">
              Confirmer la déconnexion
            </h3>
            <p className="text-gray-600 text-center mb-6">
              Êtes-vous sûr de vouloir vous déconnecter de votre compte ?
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium cursor-pointer whitespace-nowrap"
              >
                Annuler
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium cursor-pointer whitespace-nowrap"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
