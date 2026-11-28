import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Types de toast disponibles */
type ToastType = 'success' | 'error' | 'warning' | 'info';

/** Représente une notification toast */
interface Toast {
  /** Identifiant unique du toast */
  id: string;
  /** Type du toast (définit l'apparence et l'icône) */
  type: ToastType;
  /** Message à afficher */
  message: string;
  /** Durée d'affichage en millisecondes (optionnel) */
  duration?: number;
}

/** Valeur du contexte Toast */
interface ToastContextValue {
  /** Liste des toasts actifs */
  toasts: Toast[];
  /** Fonction pour ajouter un nouveau toast */
  addToast: (message: string, type?: ToastType, duration?: number) => void;
  /** Fonction pour supprimer un toast */
  removeToast: (id: string) => void;
}

/** Contexte React pour partager l'état des toasts */
const ToastContext = createContext<ToastContextValue | undefined>(undefined);

/**
 * Hook pour accéder aux fonctionnalités de toast
 * Doit être utilisé à l'intérieur d'un ToastProvider
 *
 * @throws Error si utilisé hors d'un ToastProvider
 * @returns Fonctions pour gérer les toasts
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

/** Props du ToastProvider */
interface ToastProviderProps {
  /** Composants enfants */
  children: ReactNode;
  /** Durée par défaut des toasts en millisecondes (défaut: 5000) */
  defaultDuration?: number;
}

/**
 * Provider pour le système de notifications toast
 *
 * Fournit un contexte global pour afficher des notifications temporaires.
 * Les toasts sont rendus dans un portal pour éviter les conflits z-index.
 * Supporte différents types : success, error, warning, info.
 *
 * @example
 * ```tsx
 * <ToastProvider>
 *   <App />
 * </ToastProvider>
 * ```
 */
export function ToastProvider({ children, defaultDuration = 5000 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  /**
   * Ajoute un nouveau toast à la liste
   * Le toast sera automatiquement supprimé après la durée spécifiée
   */
  const addToast = useCallback(
    (message: string, type: ToastType = 'info', duration = defaultDuration) => {
      const id = Math.random().toString(36).substring(2, 9);
      const toast: Toast = { id, type, message, duration };

      setToasts((prev) => [...prev, toast]);

      // Auto-suppression après la durée
      if (duration > 0) {
        setTimeout(() => {
          setToasts((currentToasts) => currentToasts.filter((t) => t.id !== id));
        }, duration);
      }
    },
    [defaultDuration]
  );

  /**
   * Supprime un toast de la liste
   */
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const value: ToastContextValue = {
    toasts,
    addToast,
    removeToast,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Portal pour rendre les toasts en dehors de la hiérarchie normale */}
      {typeof window !== 'undefined' &&
        createPortal(
          <div className="fixed top-24 right-4 z-50 space-y-3 max-w-sm">
            {toasts.map((toast) => (
              <ToastItem key={toast.id} toast={toast} onClose={removeToast} />
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

interface ToastItemProps {
  toast: Toast;
  onClose: (id: string) => void;
}

function ToastItem({ toast, onClose }: ToastItemProps) {
  const styles: Record<ToastType, { bg: string; icon: string; iconColor: string }> = {
    success: {
      bg: 'bg-green-50 border-l-4 border-green-500',
      icon: 'ri-check-line',
      iconColor: 'text-green-500',
    },
    error: {
      bg: 'bg-red-50 border-l-4 border-red-500',
      icon: 'ri-error-warning-line',
      iconColor: 'text-red-500',
    },
    warning: {
      bg: 'bg-orange-50 border-l-4 border-orange-500',
      icon: 'ri-alert-line',
      iconColor: 'text-orange-500',
    },
    info: {
      bg: 'bg-blue-50 border-l-4 border-blue-500',
      icon: 'ri-information-line',
      iconColor: 'text-blue-500',
    },
  };

  const style = styles[toast.type];

  return (
    <div
      className={`
        ${style.bg} rounded-lg shadow-xl p-4 flex items-start gap-3
        animate-slide-in-right min-w-[300px] max-w-md
      `}
      role="alert"
    >
      <i className={`${style.icon} ${style.iconColor} text-xl flex-shrink-0 mt-0.5`}></i>
      <p className="flex-1 text-gray-700 text-sm font-medium">{toast.message}</p>
      <button
        onClick={() => onClose(toast.id)}
        className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-colors cursor-pointer"
        aria-label="Fermer"
      >
        <i className="ri-close-line text-gray-400 text-lg"></i>
      </button>
    </div>
  );
}

// Convenience hooks
/**
 * Hook spécialisé pour les toasts de succès
 * @returns Fonction pour afficher un toast de succès
 */
export function useSuccessToast() {
  const { addToast } = useToast();
  return useCallback((message: string, duration?: number) => {
    addToast(message, 'success', duration);
  }, [addToast]);
}

/**
 * Hook spécialisé pour les toasts d'erreur
 * @returns Fonction pour afficher un toast d'erreur
 */
export function useErrorToast() {
  const { addToast } = useToast();
  return useCallback((message: string, duration?: number) => {
    addToast(message, 'error', duration);
  }, [addToast]);
}

/**
 * Hook spécialisé pour les toasts d'avertissement
 * @returns Fonction pour afficher un toast d'avertissement
 */
export function useWarningToast() {
  const { addToast } = useToast();
  return useCallback((message: string, duration?: number) => {
    addToast(message, 'warning', duration);
  }, [addToast]);
}

/**
 * Hook spécialisé pour les toasts d'information
 * @returns Fonction pour afficher un toast d'information
 */
export function useInfoToast() {
  const { addToast } = useToast();
  return useCallback((message: string, duration?: number) => {
    addToast(message, 'info', duration);
  }, [addToast]);
}

export default ToastProvider;

