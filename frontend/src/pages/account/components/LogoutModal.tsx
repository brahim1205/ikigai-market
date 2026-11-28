interface LogoutModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export default function LogoutModal({ onCancel, onConfirm }: LogoutModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4" role="dialog" aria-modal="true" aria-labelledby="logout-title">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
        <div className="flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mx-auto mb-4">
          <i className="ri-logout-box-line text-3xl text-red-600"></i>
        </div>

        <h3 id="logout-title" className="text-xl font-bold text-gray-800 text-center mb-2">
          Confirmer la déconnexion
        </h3>
        <p className="text-gray-600 text-center mb-6">Êtes-vous sûr de vouloir vous déconnecter de votre compte ?</p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium cursor-pointer whitespace-nowrap"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium cursor-pointer whitespace-nowrap"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}
