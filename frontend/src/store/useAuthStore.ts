import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getAuthService, type User, ApiError } from '../services/authService';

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
  /** Refresh Token (pour le renouvellement) */
  refreshToken: string | null;
  /** Indicateur de chargement pour les opérations async */
  loading: boolean;
  /** Indicateur d'initialisation du store */
  initialized: boolean;
  /** Interval pour le renouvellement automatique des tokens */
  autoRefreshInterval: NodeJS.Timeout | null;
  /** Compteur de tentatives de connexion ratées */
  loginAttempts: number;
  /** Timestamp de la dernière tentative de connexion */
  lastLoginAttempt: number;
  /** Timestamp de blocage (rate limiting) */
  blockedUntil: number;
  /** Définit l'utilisateur dans le store */
  setUser: (user: User | null) => void;
  /** Définit les tokens */
  setTokens: (accessToken: string | null, refreshToken?: string | null) => void;
  /** Définit l'état de chargement */
  setLoading: (loading: boolean) => void;
  /** Définit l'état d'initialisation */
  setInitialized: (initialized: boolean) => void;
  /** Définit l'interval de renouvellement automatique */
  setAutoRefreshInterval: (interval: NodeJS.Timeout | null) => void;
  /** Définit les compteurs de rate limiting */
  setLoginAttempts: (attempts: number, timestamp: number, blockedUntil: number) => void;
  /** Vérifie si l'utilisateur est bloqué par rate limiting */
  isBlocked: () => boolean;
  /** Connecte un utilisateur */
  signIn: (phone: string, password: string, email?: string) => Promise<{ error: ApiError | null }>;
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
  /** Demande un code de réinitialisation de mot de passe */
  forgotPassword: (phone: string) => Promise<{ error: ApiError | null }>;
  /** Vérifie le code et réinitialise le mot de passe */
  resetPassword: (phone: string, verificationCode: string, newPassword: string) => Promise<{ error: ApiError | null }>;
}

/**
 * Store Zustand pour la gestion de l'authentification
 */
/** Refresh en cours, partagé par tous les appelants (voir refreshAccessToken). */
let inFlightRefresh: Promise<{ error: ApiError | null }> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      loading: false,
      initialized: false,
      autoRefreshInterval: null,
      loginAttempts: 0,
      lastLoginAttempt: 0,
      blockedUntil: 0,

      setUser: (user) => set({ user }),
      setTokens: (accessToken: string | null, refreshToken?: string | null) => set({ accessToken, refreshToken: refreshToken || null }),
      setLoading: (loading) => set({ loading }),
      setInitialized: (initialized) => set({ initialized }),
      setAutoRefreshInterval: (interval) => set({ autoRefreshInterval: interval }),
      setLoginAttempts: (attempts, timestamp, blockedUntil) => set({
        loginAttempts: attempts,
        lastLoginAttempt: timestamp,
        blockedUntil
      }),
      isBlocked: () => {
        const { blockedUntil } = get();
        return Date.now() < blockedUntil;
      },

      /**
        * Connecte un utilisateur avec protection contre les attaques par force brute
        * @param phone - Numéro de téléphone
        * @param password - Mot de passe
        * @returns Résultat de la connexion
        */
      signIn: async (phone, password, email?: string) => {
        // Vérifier si l'utilisateur est bloqué par rate limiting
        if (get().isBlocked()) {
          const remainingTime = Math.ceil((get().blockedUntil - Date.now()) / 1000 / 60);
          return {
            error: new ApiError(
              `Trop de tentatives de connexion. Réessayez dans ${remainingTime} minute(s).`,
              429
            )
          };
        }

        set({ loading: true });
        const now = Date.now();

        try {
          // Envoyer phone ou email selon ce qui est fourni
          const loginData = await getAuthService().login(
            email ? { email, password } : { phone, password }
          );

          // Réinitialiser les compteurs en cas de succès
          get().setLoginAttempts(0, 0, 0);

          set({
            user: loginData.user,
            accessToken: loginData.tokens.accessToken,
            refreshToken: null
          });

          // Démarrer le renouvellement automatique des tokens
          get().startAutoRefresh();

          return { error: null };
        } catch (error: any) {
          // Incrémenter le compteur de tentatives ratées
          const { loginAttempts, lastLoginAttempt } = get();
          const newAttempts = loginAttempts + 1;

          // Si plus de 5 tentatives en 15 minutes, bloquer pendant 15 minutes
          let blockedUntil = 0;
          if (newAttempts >= 5 && (now - lastLoginAttempt) < 15 * 60 * 1000) {
            blockedUntil = now + 15 * 60 * 1000; // 15 minutes
          }

          get().setLoginAttempts(newAttempts, now, blockedUntil);

          return { error: error as ApiError };
        } finally {
          set({ loading: false });
        }
      },

      /**
        * Crée un nouveau compte utilisateur
        * @param phone - Numéro de téléphone
        * @param password - Mot de passe
        * @param fullName - Nom complet
        * @param email - Email optionnel
        * @returns Résultat de l'inscription
        */
      signUp: async (phone, password, fullName, email) => {
        set({ loading: true });

        try {
          const registerData = await getAuthService().register({
            phone,
            password,
            full_name: fullName,  // Convertir fullName en full_name pour le backend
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
            accessToken: null,
            refreshToken: null,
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
      refreshAccessToken: () => {
        // Un seul refresh à la fois : le serveur fait tourner le refresh token à chaque
        // appel, donc deux appels simultanés feraient échouer le second (et déconnecter).
        if (inFlightRefresh) {
          return inFlightRefresh;
        }

        inFlightRefresh = (async () => {
          try {
            const tokens = await getAuthService().refreshToken();
            set({
              accessToken: tokens.accessToken,
              refreshToken: null,
            });
            return { error: null };
          } catch (error: any) {
            // En cas d'erreur de refresh, déconnecter l'utilisateur
            get().signOut();
            return { error: error as ApiError };
          } finally {
            inFlightRefresh = null;
          }
        })();

        return inFlightRefresh;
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

      /**
        * Demande un code de réinitialisation de mot de passe
        * @param phone - Numéro de téléphone
        * @returns Résultat de la demande
        */
      forgotPassword: async (phone: string) => {
        try {
          await getAuthService().forgotPassword(phone);
          return { error: null };
        } catch (error: any) {
          return { error: error as ApiError };
        }
      },

      /**
        * Vérifie le code et réinitialise le mot de passe
        * @param phone - Numéro de téléphone
        * @param verificationCode - Code de vérification à 6 chiffres
        * @param newPassword - Nouveau mot de passe
        * @returns Résultat de la réinitialisation
        */
      resetPassword: async (phone: string, verificationCode: string, newPassword: string) => {
        try {
          await getAuthService().resetPassword(phone, verificationCode, newPassword);
          return { error: null };
        } catch (error: any) {
          return { error: error as ApiError };
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);

/**
 * Initialise l'état d'authentification
 * Récupère l'utilisateur depuis le localStorage et restaure la session si valide
 */
export function initializeAuth() {
  const { setUser, setTokens, setLoading, setInitialized, startAutoRefresh, refreshAccessToken } =
    useAuthStore.getState();

  // Fonction async pour gérer l'initialisation
  const init = async () => {
    setLoading(true);

    try {
      let storedUser = null;
      
      try {
        const storedAuth = localStorage.getItem('auth-storage');
        if (storedAuth) {
          const parsed = JSON.parse(storedAuth);
          storedUser = parsed.state?.user || null;
        }
      } catch {
        storedUser = null;
      }

      const state = useAuthStore.getState();
      const userToRestore = storedUser || state.user;
      
      if (userToRestore) {
        setUser(userToRestore);
        setTokens(null);

        const { error } = await refreshAccessToken();
        if (error) {
          setUser(null);
          setTokens(null);
          return;
        }

        startAutoRefresh();
      }
    } catch (error) {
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
