import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Props pour le composant Modal de base
 */
interface ModalProps {
  /** Contrôle l'affichage du modal */
  isOpen: boolean;
  /** Fonction appelée pour fermer le modal */
  onClose: () => void;
  /** Titre optionnel affiché dans l'en-tête */
  title?: string;
  /** Contenu du modal */
  children: ReactNode;
  /** Taille du modal (sm: 384px, md: 512px, lg: 640px, xl: 768px, full: 1024px) */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Afficher le bouton de fermeture (défaut: true) */
  showCloseButton?: boolean;
  /** Fermer en cliquant sur l'overlay (défaut: true) */
  closeOnOverlayClick?: boolean;
  /** Fermer avec la touche Échap (défaut: true) */
  closeOnEscape?: boolean;
}

/**
 * Styles de taille prédéfinis pour le modal
 */
const sizeStyles = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
};

/**
 * Composant Modal réutilisable avec overlay et animations
 *
 * Fonctionnalités :
 * - Rendu dans un portal React pour éviter les conflits z-index
 * - Fermeture par clic sur overlay, touche Échap ou bouton X
 * - Animations d'entrée/sortie fluides
 * - Gestion automatique du scroll du body
 * - Accessibilité avec aria-labels
 *
 * @example
 * ```tsx
 * <Modal
 *   isOpen={showModal}
 *   onClose={() => setShowModal(false)}
 *   title="Confirmer l'action"
 *   size="md"
 * >
 *   <p>Êtes-vous sûr ?</p>
 * </Modal>
 * ```
 */
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  // Gestion des événements clavier et scroll du body
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEscape) {
        onClose();
      }
    };

    if (isOpen) {
      // Ajout de l'écouteur pour la touche Échap
      document.addEventListener('keydown', handleEscape);
      // Désactivation du scroll du body
      document.body.style.overflow = 'hidden';
    }

    return () => {
      // Nettoyage des écouteurs et restauration du scroll
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, closeOnEscape, onClose]);

  // Ne rien rendre si le modal n'est pas ouvert
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Overlay avec effet de flou */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={closeOnOverlayClick ? onClose : undefined}
      />

      {/* Conteneur du modal centré */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={modalRef}
          className={`
            relative w-full ${sizeStyles[size]}
            bg-white rounded-2xl shadow-2xl transform transition-all
            animate-scale-in
          `}
          onClick={(e) => e.stopPropagation()} // Empêche la fermeture en cliquant dans le modal
        >
          {/* En-tête avec titre et bouton de fermeture */}
          {(title || showCloseButton) && (
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              {title && (
                <h2 className="text-xl font-semibold text-gray-900">
                  {title}
                </h2>
              )}
              {showCloseButton && (
                <button
                  onClick={onClose}
                  className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors cursor-pointer ml-auto"
                  aria-label="Fermer"
                >
                  <i className="ri-close-line text-xl text-gray-500"></i>
                </button>
              )}
            </div>
          )}

          {/* Contenu du modal */}
          <div className="p-6">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Confirm Dialog Component
/**
 * Props pour le composant ConfirmDialog
 */
interface ConfirmDialogProps {
  /** Contrôle l'affichage du dialog */
  isOpen: boolean;
  /** Fonction appelée pour annuler */
  onClose: () => void;
  /** Fonction appelée pour confirmer */
  onConfirm: () => void;
  /** Titre du dialog */
  title: string;
  /** Message descriptif */
  message: string;
  /** Texte du bouton de confirmation (défaut: "Confirmer") */
  confirmText?: string;
  /** Texte du bouton d'annulation (défaut: "Annuler") */
  cancelText?: string;
  /** Variante visuelle (danger: rouge, warning: orange, info: bleu) */
  variant?: 'danger' | 'warning' | 'info';
  /** Affiche un indicateur de chargement */
  loading?: boolean;
}

/**
 * Composant de dialogue de confirmation spécialisé
 *
 * Présente une boîte de dialogue modale avec :
 * - Un icône selon la variante (danger/warning/info)
 * - Un titre et un message
 * - Deux boutons : annuler et confirmer
 * - Support du chargement avec spinner
 *
 * Utilise le composant Modal de base avec une taille fixe "sm"
 * et désactive le bouton de fermeture pour forcer un choix explicite.
 *
 * @example
 * ```tsx
 * <ConfirmDialog
 *   isOpen={showDeleteDialog}
 *   onClose={() => setShowDeleteDialog(false)}
 *   onConfirm={handleDelete}
 *   title="Supprimer l'article"
 *   message="Cette action est irréversible."
 *   variant="danger"
 *   confirmText="Supprimer"
 * />
 * ```
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmer',
  cancelText = 'Annuler',
  variant = 'info',
  loading = false,
}: ConfirmDialogProps) {
  // Styles des boutons selon la variante
  const variantStyles = {
    danger: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
    warning: 'bg-orange-500 hover:bg-orange-600 focus:ring-orange-500',
    info: 'bg-[#FF6B35] hover:bg-[#E56F03] focus:ring-orange-500',
  };

  // Icônes selon la variante
  const iconVariant = {
    danger: 'ri-error-warning-fill text-red-500',
    warning: 'ri-alert-fill text-orange-500',
    info: 'ri-information-fill text-blue-500',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" showCloseButton={false}>
      <div className="text-center">
        {/* Icône de la variante */}
        <div className="mx-auto w-12 h-12 flex items-center justify-center rounded-full bg-gray-100 mb-4">
          <i className={`${iconVariant[variant]} text-2xl`}></i>
        </div>

        {/* Titre et message */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>

        {/* Boutons d'action */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`
              flex-1 px-4 py-2.5 text-white rounded-lg font-medium
              transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2
              disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer
              ${variantStyles[variant]}
            `}
          >
            {loading ? (
              // Spinner de chargement
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Chargement...
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Success Dialog Component
/**
 * Props pour le composant SuccessDialog
 */
interface SuccessDialogProps {
  /** Contrôle l'affichage du dialog */
  isOpen: boolean;
  /** Fonction appelée pour fermer */
  onClose: () => void;
  /** Titre du dialog */
  title: string;
  /** Message descriptif */
  message: string;
  /** Texte du bouton de fermeture (défaut: "OK") */
  closeText?: string;
}

/**
 * Composant de dialogue de succès
 *
 * Présente une boîte de dialogue modale avec :
 * - Un icône de succès (check)
 * - Un titre et un message
 * - Un bouton de fermeture
 *
 * Utilise le composant Modal de base avec une taille fixe "sm".
 *
 * @example
 * ```tsx
 * <SuccessDialog
 *   isOpen={showSuccessDialog}
 *   onClose={() => setShowSuccessDialog(false)}
 *   title="Opération réussie"
 *   message="La catégorie a été créée avec succès."
 * />
 * ```
 */
export function SuccessDialog({
  isOpen,
  onClose,
  title,
  message,
  closeText = 'OK',
}: SuccessDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" showCloseButton={false}>
      <div className="text-center">
        {/* Icône de succès */}
        <div className="mx-auto w-12 h-12 flex items-center justify-center rounded-full bg-green-100 mb-4">
          <i className="ri-check-line text-2xl text-green-600"></i>
        </div>

        {/* Titre et message */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>

        {/* Bouton de fermeture */}
        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 bg-[#FE7C04] text-white rounded-lg font-medium hover:bg-[#E56D03] transition-colors cursor-pointer"
        >
          {closeText}
        </button>
      </div>
    </Modal>
  );
}

// Error Dialog Component
/**
 * Props pour le composant ErrorDialog
 */
interface ErrorDialogProps {
  /** Contrôle l'affichage du dialog */
  isOpen: boolean;
  /** Fonction appelée pour fermer */
  onClose: () => void;
  /** Titre du dialog */
  title: string;
  /** Message descriptif */
  message: string;
  /** Texte du bouton de fermeture (défaut: "OK") */
  closeText?: string;
}

/**
 * Composant de dialogue d'erreur
 *
 * Présente une boîte de dialogue modale avec :
 * - Un icône d'erreur (X)
 * - Un titre et un message
 * - Un bouton de fermeture
 *
 * Utilise le composant Modal de base avec une taille fixe "sm".
 *
 * @example
 * ```tsx
 * <ErrorDialog
 *   isOpen={showErrorDialog}
 *   onClose={() => setShowErrorDialog(false)}
 *   title="Erreur"
 *   message="Une erreur s'est produite."
 * />
 * ```
 */
export function ErrorDialog({
  isOpen,
  onClose,
  title,
  message,
  closeText = 'OK',
}: ErrorDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" showCloseButton={false}>
      <div className="text-center">
        {/* Icône d'erreur */}
        <div className="mx-auto w-12 h-12 flex items-center justify-center rounded-full bg-red-100 mb-4">
          <i className="ri-error-warning-line text-2xl text-red-600"></i>
        </div>

        {/* Titre et message */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>

        {/* Bouton de fermeture */}
        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors cursor-pointer"
        >
          {closeText}
        </button>
      </div>
    </Modal>
  );
}

export default Modal;

