import { useEffect, useRef } from 'react';

interface LogoutModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}

/** Confirmation de déconnexion : <dialog> natif (focus piégé, fermeture avec Échap). */
export default function LogoutModal({ onCancel, onConfirm }: LogoutModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="logout-title"
      onClose={onCancel}
      className="w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-white p-6 shadow-pop backdrop:bg-gray-900/40 backdrop:backdrop-blur-sm"
    >
      <h2 id="logout-title" className="text-lg font-bold">
        Se déconnecter ?
      </h2>
      <p className="mt-2 text-sm text-gray-600">Votre panier et vos favoris restent enregistrés sur cet appareil.</p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          autoFocus
          onClick={() => ref.current?.close()}
          className="h-11 flex-1 rounded-full bg-white text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
        >
          Annuler
        </button>
        <button type="button" onClick={onConfirm} className="h-11 flex-1 rounded-full bg-gray-900 text-sm font-semibold text-white hover:bg-gray-800">
          Se déconnecter
        </button>
      </div>
    </dialog>
  );
}
