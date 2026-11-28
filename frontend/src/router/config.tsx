
import { lazy } from 'react';
import { RouteObject, Outlet } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { ProtectedRoute, GuestRoute } from '../components/ProtectedRoute';

const HomePage = lazy(() => import('../pages/home/page'));
const LoginPage = lazy(() => import('../pages/login/page'));
const RegisterPage = lazy(() => import('../pages/register/page'));
const UnauthorizedPage = lazy(() => import('../pages/unauthorized/page'));
const ResetPasswordPage = lazy(() => import('../pages/reset-password/page'));
const UnsubscribePage = lazy(() => import('../pages/unsubscribe/page'));
const LegalPage = lazy(() => import('../pages/legal/page'));
const AccountPage = lazy(() => import('../pages/account/page'));
const CartPage = lazy(() => import('../pages/cart/page'));
const CheckoutPage = lazy(() => import('../pages/checkout/page'));
const WishlistPage = lazy(() => import('../pages/wishlist/page'));
const ProductPage = lazy(() => import('../pages/product/page'));
const PromotionsPage = lazy(() => import('../pages/promotions/page'));
const CatalogPage = lazy(() => import('../pages/catalog/page'));
const ContactPage = lazy(() => import('../pages/contact/page'));
const OrderDetailsPage = lazy(() => import('../pages/order-details/page'));
const OrderConfirmationPage = lazy(() => import('../pages/order-confirmation/page'));
const AdminPage = lazy(() => import('../pages/admin/page'));
const AdminSalesPage = lazy(() => import('../pages/admin/sales/page'));
const AdminInboxPage = lazy(() => import('../pages/admin/inbox/page'));
const AdminCatalogPage = lazy(() => import('../pages/admin/catalog/page'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/categories/page'));
const AdminCustomersPage = lazy(() => import('../pages/admin/customers/page'));
const AdminPaymentsPage = lazy(() => import('../pages/admin/payments/page'));
const AdminMarketingPage = lazy(() => import('../pages/admin/marketing/page'));
const AdminPromoCodesPage = lazy(() => import('../pages/admin/promo-codes/page'));
const AdminAnalyticsPage = lazy(() => import('../pages/admin/analytics/page'));
const AdminSettingsPage = lazy(() => import('../pages/admin/settings/page'));
const NotFoundPage = lazy(() => import('../pages/NotFound'));

// Layout partagé pour les pages admin
function AdminLayoutWrapper() {
  return (
    <ProtectedRoute requireAuth requireAdmin>
      <AdminLayout>
        <Outlet />
      </AdminLayout>
    </ProtectedRoute>
  );
}

const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/login',
    element: <GuestRoute><LoginPage /></GuestRoute>,
  },
  {
    path: '/register',
    element: <GuestRoute><RegisterPage /></GuestRoute>,
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    path: '/account',
    element: <ProtectedRoute requireAuth><AccountPage /></ProtectedRoute>,
  },
  {
    path: '/cart',
    element: <CartPage />,
  },
  {
    path: '/checkout',
    element: <ProtectedRoute requireAuth><CheckoutPage /></ProtectedRoute>,
  },
  {
    path: '/wishlist',
    element: <WishlistPage />,
  },
  {
    path: '/product/:id',
    element: <ProductPage />,
  },
  {
    path: '/promotions',
    element: <PromotionsPage />,
  },
  {
    path: '/catalog',
    element: <CatalogPage />,
  },
  {
    path: '/contact',
    element: <ContactPage />,
  },
  {
    path: '/desinscription',
    element: <UnsubscribePage />,
  },
  {
    path: '/conditions',
    element: <LegalPage />,
  },
  {
    path: '/order/:id',
    element: <OrderDetailsPage />,
  },
  {
    path: '/order-confirmation/:orderId',
    element: <ProtectedRoute requireAuth><OrderConfirmationPage /></ProtectedRoute>,
  },
  {
    path: '/order-success/:orderId',
    element: <ProtectedRoute requireAuth><OrderConfirmationPage /></ProtectedRoute>,
  },
  {
    path: '/order-cancelled/:orderId',
    element: <ProtectedRoute requireAuth><OrderConfirmationPage /></ProtectedRoute>,
  },
  {
    path: '/admin',
    element: <AdminLayoutWrapper />,
    children: [
      {
        index: true,
        element: <AdminPage />,
      },
      {
        path: 'sales',
        element: <AdminSalesPage />,
      },
      {
        path: 'inbox',
        element: <AdminInboxPage />,
      },
      {
        path: 'catalog',
        element: <AdminCatalogPage />,
      },
      {
        path: 'categories',
        element: <AdminCategoriesPage />,
      },
      {
        path: 'customers',
        element: <AdminCustomersPage />,
      },
      {
        path: 'payments',
        element: <AdminPaymentsPage />,
      },
      {
        path: 'marketing',
        element: <AdminMarketingPage />,
      },
      {
        path: 'promo-codes',
        element: <AdminPromoCodesPage />,
      },
      {
        path: 'analytics',
        element: <AdminAnalyticsPage />,
      },
      {
        path: 'settings',
        element: <AdminSettingsPage />,
      },
      {
        path: 'orders/:id',
        element: <OrderDetailsPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];

export default routes;
