import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from 'lib/reactQuery'
import { AppRoutes } from 'router'
import { I18nextProvider } from 'react-i18next'
import i18n from 'i18n'
import { ErrorBoundary } from 'components/ErrorBoundary'
import { ToastProvider } from 'components/ui/Toast'
import { PopupManager } from 'components/PopupManager'
import { MaintenanceGate } from 'components/MaintenanceGate'
import { initializeAuth, useAuthStore } from 'store/useAuthStore'
import { initializeAuthService } from './services/authService'
import { initializeCategoryService } from './services/categoryService'
import { initializeOrdersService } from './services/ordersService'
import { initializeMarketingService } from './services/marketingService'
import { initializeAnalyticsService } from './services/analyticsService'
import { useEffect } from 'react'
import './i18n'
import './index.css'
import App from './App'

// Fallback de chargement pour les composants lazy
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
      <div className="text-center">
        <i className="ri-loader-4-line text-4xl text-brand animate-spin"></i>
        <p className="mt-4 text-gray-600 text-sm">Chargement...</p>
      </div>
    </div>
  );
}

/**
 * Composant racine de l'application IKIGAÏ Market
 *
 * Ce composant configure tous les providers globaux nécessaires :
 * - BrowserRouter : Routage client avec React Router
 * - ErrorBoundary : Gestion globale des erreurs non capturées
 * - ToastProvider : Système de notifications toast
 * - I18nextProvider : Internationalisation (i18n)
 *
 * Initialise également l'écouteur d'authentification au montage.
 */
function AppWithProviders() {
  // Initialiser les services une seule fois au montage
  useEffect(() => {
    initializeAuthService(
      () => useAuthStore.getState().accessToken,
      () => useAuthStore.getState().refreshToken,
      () => useAuthStore.getState().refreshAccessToken()
    )

    initializeCategoryService(
      () => useAuthStore.getState().accessToken,
      () => null,
      () => useAuthStore.getState().refreshAccessToken()
    )

    initializeOrdersService(
      () => useAuthStore.getState().accessToken,
      () => null,
      () => useAuthStore.getState().refreshAccessToken()
    )

    initializeMarketingService(
      () => useAuthStore.getState().accessToken,
      () => null,
      () => useAuthStore.getState().refreshAccessToken()
    )

    initializeAnalyticsService(
      () => useAuthStore.getState().accessToken,
      () => null,
      () => useAuthStore.getState().refreshAccessToken()
    )
  }, [])

  // Initialise l'état d'authentification au montage du composant
  useEffect(() => {
    const cleanup = initializeAuth()
    return cleanup
  }, [])

  return (
    <>
      {/* Router principal avec support du sous-chemin de base */}
      <BrowserRouter>
        {/* Gestion globale des erreurs avec fallback UI */}
        <ErrorBoundary>
          {/* Provider pour React Query */}
          <QueryClientProvider client={queryClient}>
            {/* Provider pour le système de notifications toast */}
            <ToastProvider>
              {/* Provider d'internationalisation pour le support multilingue */}
              <I18nextProvider i18n={i18n}>
                {/* Routes de l'application définies dans router/config.tsx */}
                <Suspense fallback={<LoadingFallback />}>
                  <MaintenanceGate>
                    <AppRoutes />
                  </MaintenanceGate>
                </Suspense>
                {/* Gestionnaire centralisé des popups */}
                <PopupManager />
              </I18nextProvider>
            </ToastProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </BrowserRouter>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppWithProviders />
  </StrictMode>,
)
