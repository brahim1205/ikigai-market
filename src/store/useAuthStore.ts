import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getAuthService, type User, type LoginRequest, type RegisterRequest, ApiError } from '../services/authService';

// Fonction utilitaire pour décoder l'expiration du JWT
function getTokenExpiryTime(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload));
    return decoded.exp;
  } catch {
    return null;
  }
}

// Fonction pour vérifier si le token expire bientôt (dans moins de 5 minutes)
function isTokenExpiringSoon(token: string | null): boolean {
  if (!token) return true;
  const expiryTime = getTokenExpiryTime(token);
  if (!expiryTime) return true;
  const now = Math.floor(Date.now() / 1000);
  const fiveMinutesFromNow = now + 5 * 60; // 5 minutes en secondes
  return expiryTime < fiveMinutesFromNow;
}

/**
 * Interface définissant l'état d'authentification de l'application
 */
interface AuthState {
  /** Utilisateur actuellement connecté */
  user: User | null;
  /** Access Token (en mémoire) */
  accessToken: string | null;
  /** Indicateur de chargement pour les opérations async */
  loading: boolean;
  /** Indicateur d'initialisation du store */
  initialized: boolean;
  /** Interval pour le renouvellement automatique des tokens */
  autoRefreshInterval: NodeJS.Timeout | null;
  /** Définit l'utilisateur dans le store */
  setUser: (user: User | null) => void;
  /** Définit les tokens */
  setTokens: (accessToken: string | null) => void;
  /** Définit l'état de chargement */
  setLoading: (loading: boolean) => void;
  /** Définit l'état d'initialisation */
  setInitialized: (initialized: boolean) => void;
  /** Définit l'interval de renouvellement automatique */
  setAutoRefreshInterval: (interval: NodeJS.Timeout | null) => void;
  /** Connecte un utilisateur */
  signIn: (phone: string, password: string) => Promise<{ error: ApiError | null }>;
  /** Crée un nouveau compte utilisateur */
  signUp: (phone: string, password: string, full_name: string, email?: string) => Promise<{ error: ApiError | null; data?: any }>;
  /** Déconnecte l'utilisateur actuel */
  signOut: () => Promise<void>;
  /** Récupère le profil utilisateur */
  getProfile: () => Promise<{ error: ApiError | null; data?: any }>;
  /** Refresh le token d'accès */
  refreshAccessToken: () => Promise<{ error: ApiError | null }>;
  /** Démarre le renouvellement automatique des tokens */
  startAutoRefresh: () => void;
  /** Arrête le renouvellement automatique des tokens */
  stopAutoRefresh: () => void;
}

/**
 * Store Zustand pour la gestion de l'authentification
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      loading: false,
      initialized: false,
      autoRefreshInterval: null,

      setUser: (user) => set({ user }),
      setTokens: (accessToken) => set({ accessToken }),
      setLoading: (loading) => set({ loading }),
      setInitialized: (initialized) => set({ initialized }),
      setAutoRefreshInterval: (interval) => set({ autoRefreshInterval: interval }),

      /**
        * Connecte un utilisateur
        * @param phone - Numéro de téléphone
        * @param password - Mot de passe
        * @returns Résultat de la connexion
        */
      signIn: async (phone, password) => {
        set({ loading: true });

        try {
          const loginData = await getAuthService().login({ phone, password });
          set({
            user: loginData.user,
            accessToken: loginData.tokens.accessToken
          });

          // Démarrer le renouvellement automatique des tokens
          get().startAutoRefresh();

          return { error: null };
        } catch (error: any) {
          return { error: error as ApiError };
        } finally {
          set({ loading: false });
        }
      },

      /**
        * Crée un nouveau compte utilisateur
        * @param phone - Numéro de téléphone
        * @param password - Mot de passe
        * @param full_name - Nom complet
        * @param email - Email optionnel
        * @returns Résultat de l'inscription
        */
      signUp: async (phone, password, full_name, email) => {
        set({ loading: true });

        try {
          const registerData = await getAuthService().register({
            phone,
            password,
            full_name,
            email
          });
          set({
            user: registerData.user,
            accessToken: registerData.tokens.accessToken
          });

          // Démarrer le renouvellement automatique des tokens
          get().startAutoRefresh();

          return { error: null, data: { user: registerData.user } };
        } catch (error: any) {
          return { error: error as ApiError, data: null };
        } finally {
          set({ loading: false });
        }
      },

      /**
        * Déconnecte l'utilisateur actuel
        */
      signOut: async () => {
        set({ loading: true });

        try {
          await getAuthService().logout();
        } catch (error) {
          // Même en cas d'erreur, on déconnecte côté frontend
        } finally {
          // Arrêter le renouvellement automatique
          get().stopAutoRefresh();

          set({
            user: null,
            accessToken: null
          });
          set({ loading: false });
        }
      },

      /**
        * Récupère le profil utilisateur
        * @returns Profil de l'utilisateur
        */
      getProfile: async () => {
        set({ loading: true });

        try {
          // Pour l'instant, on utilise les données du store
          // TODO: Implémenter un endpoint /auth/profile si nécessaire
          const user = get().user;
          if (user) {
            return { error: null, data: { user } };
          }
          return { error: new ApiError('Utilisateur non connecté'), data: null };
        } catch (error: any) {
          return { error: error as ApiError, data: null };
        } finally {
          set({ loading: false });
        }
      },

      /**
        * Refresh le token d'accès
        */
      refreshAccessToken: async () => {
        try {
          const tokens = await getAuthService().refreshToken();
          set({
            accessToken: tokens.accessToken
          });
          return { error: null };
        } catch (error: any) {
          // En cas d'erreur de refresh, déconnecter l'utilisateur
          get().signOut();
          return { error: error as ApiError };
        }
      },

      /**
        * Démarre le renouvellement automatique des tokens
        */
      startAutoRefresh: () => {
        const { autoRefreshInterval, accessToken } = get();

        // Arrêter l'interval existant s'il y en a un
        if (autoRefreshInterval) {
          clearInterval(autoRefreshInterval);
        }

        // Ne démarrer que si on a l'access token
        if (!accessToken) {
          return;
        }

        // Vérifier toutes les minutes si le token expire bientôt
        const interval = setInterval(async () => {
          const currentAccessToken = get().accessToken;
          if (currentAccessToken && isTokenExpiringSoon(currentAccessToken)) {
            const { error } = await get().refreshAccessToken();
            if (error) {
              // En cas d'erreur de refresh, déconnecter l'utilisateur
              get().signOut();
            }
          }
        }, 60 * 1000); // Vérifier chaque minute

        set({ autoRefreshInterval: interval });
      },

      /**
        * Arrête le renouvellement automatique des tokens
        */
      stopAutoRefresh: () => {
        const { autoRefreshInterval } = get();
        if (autoRefreshInterval) {
          clearInterval(autoRefreshInterval);
          set({ autoRefreshInterval: null });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
            user: state.user,
            accessToken: state.accessToken,
          }),
    }
  )
);

/**
 * Initialise l'état d'authentification
 * Récupère l'utilisateur et les tokens depuis le localStorage si disponible
 */
export function initializeAuth() {
  const { setUser, setTokens, setLoading, setInitialized, refreshAccessToken } = useAuthStore.getState();

  // Fonction async pour gérer l'initialisation
  const init = async () => {
    setLoading(true);

    try {
      // Récupérer l'utilisateur du localStorage (persisté par Zustand)
      const state = useAuthStore.getState();

      if (state.user && state.accessToken) {
        // Session persistée, démarrer le renouvellement automatique
        useAuthStore.getState().startAutoRefresh();
      } else {
        // Tokens manquants, nettoyer l'état
        setUser(null);
        setTokens(null);
      }
    } catch (error) {
      // En cas d'erreur, nettoyer l'état
      setUser(null);
      setTokens(null);
    } finally {
      setInitialized(true);
      setLoading(false);
    }
  };

  // Lancer l'initialisation
  init();

  // Retourner une fonction de nettoyage vide
  return () => {};
}

