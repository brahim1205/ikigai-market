import { BrowserRouter } from "react-router-dom";
import { AppRoutes } from "router";
import { I18nextProvider } from "react-i18next";
import i18n from "i18n";
import { ErrorBoundary } from "components/ErrorBoundary";
import { ToastProvider } from "components/ui/Toast";
import { initializeAuth, useAuthStore } from "store/useAuthStore";
import { initializeAuthService } from "./services/authService";
import { initializeCategoryService } from "./services/categoryService";
import { useEffect } from "react";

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
function App() {
  // Initialiser les services avant le montage
  initializeAuthService(
    () => useAuthStore.getState().accessToken,
    () => null,
    () => useAuthStore.getState().refreshAccessToken()
  );

  initializeCategoryService(
    () => useAuthStore.getState().accessToken,
    () => null,
    () => useAuthStore.getState().refreshAccessToken()
  );

  // Initialise l'état d'authentification au montage du composant
  useEffect(() => {
    const cleanup = initializeAuth();
    return cleanup;
  }, []);

  return (
    <>
      {/* Router principal avec support du sous-chemin de base */}
      <BrowserRouter>
        {/* Gestion globale des erreurs avec fallback UI */}
        <ErrorBoundary>
          {/* Provider pour le système de notifications toast */}
          <ToastProvider>
            {/* Provider d'internationalisation pour le support multilingue */}
            <I18nextProvider i18n={i18n}>
              {/* Routes de l'application définies dans router/config.tsx */}
              <AppRoutes />
            </I18nextProvider>
          </ToastProvider>
        </ErrorBoundary>
      </BrowserRouter>
    </>
  );
}

export default App;
