import { useState, useCallback, useEffect } from 'react';

export interface PopupConfig {
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export interface PopupState extends PopupConfig {
  id: string;
  isOpen: boolean;
}

let globalPopups: PopupState[] = [];
const popupSubscribers = new Set<(popups: PopupState[]) => void>();

function notifySubscribers() {
  popupSubscribers.forEach((listener) => listener(globalPopups));
}

function addGlobalPopup(popup: PopupState) {
  globalPopups = [...globalPopups, popup];
  notifySubscribers();
}

function updateGlobalPopups(updater: (prev: PopupState[]) => PopupState[]) {
  globalPopups = updater(globalPopups);
  notifySubscribers();
}

/**
 * Hook pour gérer les popups de manière centralisée
 * Remplace les alert() natifs par des composants de popup modernes
 */
export function usePopup() {
  const [popups, setPopups] = useState<PopupState[]>(globalPopups);

  useEffect(() => {
    popupSubscribers.add(setPopups);
    setPopups(globalPopups);
    return () => {
      popupSubscribers.delete(setPopups);
    };
  }, []);

  /**
   * Affiche un popup de succès
   */
  const showSuccess = useCallback((title: string, message: string, onConfirm?: () => void) => {
    const id = `popup-${Date.now()}-${Math.random()}`;
    const popup: PopupState = {
      id,
      title,
      message,
      type: 'success',
      confirmText: 'OK',
      isOpen: true,
      onConfirm: () => {
        onConfirm?.();
        closePopup(id);
      },
    };
    addGlobalPopup(popup);
  }, []);

  /**
   * Affiche un popup d'erreur
   */
  const showError = useCallback((title: string, message: string, onConfirm?: () => void) => {
    const id = `popup-${Date.now()}-${Math.random()}`;
    const popup: PopupState = {
      id,
      title,
      message,
      type: 'error',
      confirmText: 'OK',
      isOpen: true,
      onConfirm: () => {
        onConfirm?.();
        closePopup(id);
      },
    };
    addGlobalPopup(popup);
  }, []);

  /**
   * Affiche un popup d'avertissement
   */
  const showWarning = useCallback((title: string, message: string, onConfirm?: () => void) => {
    const id = `popup-${Date.now()}-${Math.random()}`;
    const popup: PopupState = {
      id,
      title,
      message,
      type: 'warning',
      confirmText: 'OK',
      isOpen: true,
      onConfirm: () => {
        onConfirm?.();
        closePopup(id);
      },
    };
    addGlobalPopup(popup);
  }, []);

  /**
   * Affiche un popup d'information
   */
  const showInfo = useCallback((title: string, message: string, onConfirm?: () => void) => {
    const id = `popup-${Date.now()}-${Math.random()}`;
    const popup: PopupState = {
      id,
      title,
      message,
      type: 'info',
      confirmText: 'OK',
      isOpen: true,
      onConfirm: () => {
        onConfirm?.();
        closePopup(id);
      },
    };
    addGlobalPopup(popup);
  }, []);

  /**
   * Affiche un popup de confirmation
   */
  const showConfirm = useCallback((
    title: string,
    message: string,
    onConfirm: () => void,
    onCancel?: () => void,
    confirmText = 'Confirmer',
    cancelText = 'Annuler'
  ) => {
    const id = `popup-${Date.now()}-${Math.random()}`;
    const popup: PopupState = {
      id,
      title,
      message,
      type: 'warning',
      confirmText,
      cancelText,
      isOpen: true,
      onConfirm: () => {
        onConfirm();
        closePopup(id);
      },
      onCancel: () => {
        onCancel?.();
        closePopup(id);
      },
    };
    addGlobalPopup(popup);
  }, []);

  /**
   * Ferme un popup spécifique
   */
  const closePopup = useCallback((id: string) => {
    updateGlobalPopups((prev) =>
      prev.map((popup) => (popup.id === id ? { ...popup, isOpen: false } : popup))
    );

    // Supprime le popup après l'animation de fermeture
    setTimeout(() => {
      updateGlobalPopups((prev) => prev.filter((popup) => popup.id !== id));
    }, 300);
  }, []);

  /**
   * Ferme tous les popups
   */
  const closeAllPopups = useCallback(() => {
    updateGlobalPopups((prev) => prev.map((popup) => ({ ...popup, isOpen: false })));
    setTimeout(() => {
      updateGlobalPopups(() => []);
    }, 300);
  }, []);

  return {
    popups,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showConfirm,
    closePopup,
    closeAllPopups,
  };
}

/**
 * Fonction utilitaire pour remplacer alert() - à utiliser dans les composants
 */
export const popup = {
  success: (title: string, message: string) => {
    // Cette fonction sera remplacée par le hook usePopup dans les composants
  },
  error: (title: string, message: string) => {
    // Gestion des erreurs
  },
  warning: (title: string, message: string) => {
    // Avertissements
  },
  info: (title: string, message: string) => {
    // Informations
  },
  confirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
    // Pour les tests, on peut simuler une confirmation
    onConfirm();
  },
};
