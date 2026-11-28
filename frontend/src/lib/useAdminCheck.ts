import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { usePopup } from '../hooks/usePopup';

export function useAdminCheck() {
  const navigate = useNavigate();
  const { user, loading: authLoading, initialized } = useAuthStore();
  const { showError } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        // Essayer de récupérer depuis localStorage
        try {
          const storedAuth = localStorage.getItem('auth-storage');
          if (storedAuth) {
            const parsed = JSON.parse(storedAuth);
            const storedUser = parsed.state?.user;
            const storedToken = parsed.state?.accessToken;
            
            if (storedUser && storedToken && storedUser.role === 'admin') {
              // Restaurer l'utilisateur
              useAuthStore.getState().setUser(storedUser);
              useAuthStore.getState().setTokens(storedToken, parsed.state?.refreshToken);
              setIsAdmin(true);
              setLoading(false);
              return;
            }
          }
        } catch (e) {
          console.error('Erreur lecture localStorage:', e);
        }
        
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'admin') {
          showError('Accès refusé', 'Vous n\'êtes pas administrateur');
          navigate('/');
          return;
        }

        setIsAdmin(true);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        navigate('/');
      }
    };

    // Attendre que l'initialisation soit terminée
    if (initialized) {
      checkAdmin();
    }
  }, [user, initialized, navigate, authLoading]);

  return { isAdmin, loading: !initialized || loading };
}