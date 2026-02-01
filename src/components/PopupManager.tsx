import { usePopup } from '../hooks/usePopup';
import { SuccessDialog, ErrorDialog, ConfirmDialog } from './ui/Modal';

/**
 * Gestionnaire centralisé des popups
 * Ce composant doit être ajouté à la racine de l'application (App.tsx)
 * pour que tous les popups soient rendus correctement.
 */
export function PopupManager() {
  const { popups, closePopup } = usePopup();

  return (
    <>
      {popups.map((popup) => {
        if (popup.type === 'success') {
          return (
            <SuccessDialog
              key={popup.id}
              isOpen={popup.isOpen}
              onClose={() => closePopup(popup.id)}
              title={popup.title}
              message={popup.message}
              closeText={popup.confirmText}
            />
          );
        }

        if (popup.type === 'error') {
          return (
            <ErrorDialog
              key={popup.id}
              isOpen={popup.isOpen}
              onClose={() => closePopup(popup.id)}
              title={popup.title}
              message={popup.message}
              closeText={popup.confirmText}
            />
          );
        }

        if (popup.type === 'warning' || popup.type === 'info') {
          return (
            <ConfirmDialog
              key={popup.id}
              isOpen={popup.isOpen}
              onClose={() => popup.onCancel ? popup.onCancel() : closePopup(popup.id)}
              onConfirm={() => popup.onConfirm?.()}
              title={popup.title}
              message={popup.message}
              confirmText={popup.confirmText || 'OK'}
              cancelText={popup.cancelText}
              variant={popup.type === 'warning' ? 'warning' : 'info'}
            />
          );
        }

        return null;
      })}
    </>
  );
}

export default PopupManager;