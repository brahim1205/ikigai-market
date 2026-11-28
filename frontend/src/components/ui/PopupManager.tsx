import { PopupState, usePopup } from '@/hooks/usePopup';
import { createContext, useContext, ReactNode } from 'react';

const PopupContext = createContext<ReturnType<typeof usePopup> | null>(null);

export function usePopupContext() {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error('usePopupContext doit être utilisé avec PopupProvider');
  }
  return context;
}

interface PopupProviderProps {
  children: ReactNode;
}

export function PopupProvider({ children }: PopupProviderProps) {
  const popupMethods = usePopup();

  return (
    <PopupContext.Provider value={popupMethods}>
      {children}
      <PopupOverlay popups={popupMethods.popups} onClose={popupMethods.closePopup} />
    </PopupContext.Provider>
  );
}

interface PopupOverlayProps {
  popups: PopupState[];
  onClose: (id: string) => void;
}

function PopupOverlay({ popups, onClose }: PopupOverlayProps) {
  return (
    <>
      {popups.filter(p => p.isOpen).map((popup) => (
        <PopupComponent key={popup.id} popup={popup} onClose={onClose} />
      ))}
    </>
  );
}

interface PopupComponentProps {
  popup: PopupState;
  onClose: (id: string) => void;
}

function PopupComponent({ popup, onClose }: PopupComponentProps) {
  const getIcon = () => {
    switch (popup.type) {
      case 'success':
        return 'ri-check-line';
      case 'error':
        return 'ri-error-warning-line';
      case 'warning':
        return 'ri-alert-line';
      case 'info':
        return 'ri-information-line';
    }
  };

  const getColors = () => {
    switch (popup.type) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const getIconColors = () => {
    switch (popup.type) {
      case 'success':
        return 'text-green-500';
      case 'error':
        return 'text-red-500';
      case 'warning':
        return 'text-yellow-500';
      case 'info':
        return 'text-blue-500';
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose(popup.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
      onClick={handleBackdropClick}
    >
      <div className={`w-full max-w-md p-6 bg-white rounded-xl shadow-2xl animate-fade-in ${getColors()}`}>
        <div className="flex flex-col items-center text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${getColors()}`}>
            <i className={`${getIcon()} text-3xl ${getIconColors()}`}></i>
          </div>
          <h3 className="text-xl font-bold mb-2 text-gray-800">{popup.title}</h3>
          <p className="text-gray-600 mb-6">{popup.message}</p>
          <div className="flex gap-3 w-full">
            {popup.cancelText && (
              <button
                onClick={() => popup.onCancel?.()}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium cursor-pointer"
              >
                {popup.cancelText}
              </button>
            )}
            <button
              onClick={() => popup.onConfirm?.()}
              className={`flex-1 px-4 py-3 rounded-lg font-medium cursor-pointer transition-colors ${
                popup.type === 'error'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : popup.type === 'warning'
                  ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                  : popup.type === 'success'
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {popup.confirmText || 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PopupProvider;
