import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../lib/apiClient';
import { useAuthStore } from '../store/useAuthStore';
import { API_CONFIG } from '../lib/apiConfig';

export interface NotificationData {
  id: string;
  type: 'order' | 'payment' | 'user' | 'system' | 'connection';
  title: string;
  message: string;
  data?: any;
  timestamp: string;
  read?: boolean;
}

// Singleton pour partager l'état des notifications entre tous les composants
let sharedEventSource: EventSource | null = null;
let sharedNotifications: NotificationData[] = [];
let sharedIsConnected = false;
let subscriberCount = 0;

const notifySubscribers = () => {
  // Créer un événement personnalisé pour notifier les subscribers
  window.dispatchEvent(new CustomEvent('notifications-updated', {
    detail: {
      notifications: sharedNotifications,
      isConnected: sharedIsConnected
    }
  }));
};

// Singleton SSE Connection Manager
const getSingletonEventSource = (onMessage?: (notification: NotificationData) => void): EventSource | null => {
  if (sharedEventSource && sharedEventSource.readyState === EventSource.OPEN) {
    return sharedEventSource;
  }

  // Fermer l'ancienne connexion si elle existe
  if (sharedEventSource) {
    sharedEventSource.close();
    sharedEventSource = null;
  }

  // Utiliser la configuration centralisée
  const baseUrl = API_CONFIG.BASE_URL;
  
  // Get token from auth store - handle null/undefined
  const token = useAuthStore.getState().accessToken;
  
  // Don't create EventSource without token
  if (!token) {
    return null;
  }
  
  // Authentification par le cookie httpOnly de session : un token dans l'URL
  // fuiterait dans les journaux, et le backend le refuse.
  const es = new EventSource(`${baseUrl}/admin/notifications/stream`, { withCredentials: true });

  es.onopen = () => {
    sharedIsConnected = true;
    notifySubscribers();
  };

  es.onmessage = (event) => {
    try {
      const notification: NotificationData = JSON.parse(event.data);

      // Ne pas ajouter les messages de connexion
      if (notification.type === 'connection') {
        return;
      }

      sharedNotifications = [notification, ...sharedNotifications];
      notifySubscribers();

      if (onMessage) {
        onMessage(notification);
      }

      // Afficher une notification toast si supporté
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.ico',
          tag: notification.id
        });
      }

      // Jouer un son de notification si disponible
      playNotificationSound();

    } catch {
      // Silencieusement ignorer les erreurs de parsing
    }
  };

  es.onerror = () => {
    sharedIsConnected = false;
    notifySubscribers();
    // Connexion perdue (réseau, redéploiement de l'API, session expirée) : on referme et
    // on se reconnecte avec un délai croissant, tant qu'une page admin est ouverte.
    es.close();
    if (sharedEventSource === es) sharedEventSource = null;
    scheduleReconnect();
  };
  es.addEventListener('open', () => {
    reconnectDelay = 2000;
    // Récupérer les notifications arrivées pendant la coupure
    window.dispatchEvent(new Event('notifications-reconnected'));
  });

  sharedEventSource = es;
  return es;
};

let reconnectTimer: number | null = null;
let reconnectDelay = 2000;

const scheduleReconnect = () => {
  if (reconnectTimer !== null || subscriberCount === 0) return;
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    if (subscriberCount > 0 && !sharedEventSource) getSingletonEventSource();
  }, reconnectDelay);
  reconnectDelay = Math.min(reconnectDelay * 2, 60000);
};

const closeSingletonConnection = () => {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (sharedEventSource) {
    sharedEventSource.close();
    sharedEventSource = null;
    sharedIsConnected = false;
    notifySubscribers();
  }
};

const SOUND_KEY = 'ikigai-admin-notification-sound';

/** Préférence « son des notifications », propre à cet appareil (activée par défaut). */
export const isSoundEnabled = (): boolean => {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
};

export const setSoundEnabled = (enabled: boolean) => {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
  } catch {
    /* stockage indisponible */
  }
};

// Fonction utilitaire pour jouer un son de notification
const playNotificationSound = () => {
  if (!isSoundEnabled()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch {
    console.debug('Son de notification non disponible');
  }
};

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const { accessToken: token } = useAuthStore();
  const initializedRef = useRef(false);

  // Charger les notifications depuis l'API (depuis la base de données)
  const loadNotifications = useCallback(async () => {
    if (!token) return;
    
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/admin/notifications?limit=50&include_read=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data.notifications) {
          // Fusionner avec les notifications en temps réel
          const dbNotifications = data.data.notifications;
          // Garder les notifications en temps réel qui sont plus récentes
          const merged = [...sharedNotifications];
          
          // Ajouter les notifications de la DB qui ne sont pas déjà présentes
          dbNotifications.forEach((dbNotif: NotificationData) => {
            if (!merged.find(n => n.id === dbNotif.id)) {
              merged.push(dbNotif);
            }
          });
          
          // Trier par date décroissante
          merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          
          setNotifications(merged);
          sharedNotifications = merged;
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    }
  }, [token]);

  // S'abonner aux mises à jour du singleton
  useEffect(() => {
    subscriberCount++;
    
    // Initialiser l'état avec les valeurs partagées
    setNotifications([...sharedNotifications]);
    setIsConnected(sharedIsConnected);

    const handleUpdate = (event: CustomEvent) => {
      setNotifications([...event.detail.notifications]);
      setIsConnected(event.detail.isConnected);
    };

    window.addEventListener('notifications-updated', handleUpdate as EventListener);
    const handleReconnected = () => loadNotifications();
    window.addEventListener('notifications-reconnected', handleReconnected);

    // Se connecter au singleton si pas déjà fait
    if (token && !sharedEventSource) {
      getSingletonEventSource();
    }

    // Charger les notifications depuis la base de données
    if (token && !initializedRef.current) {
      initializedRef.current = true;
      loadNotifications();
    }

    return () => {
      subscriberCount--;
      window.removeEventListener('notifications-updated', handleUpdate as EventListener);
      window.removeEventListener('notifications-reconnected', handleReconnected);
      
      // Ne fermer la connexion que si c'était le dernier subscriber
      if (subscriberCount === 0) {
        closeSingletonConnection();
      }
    };
  }, [token, loadNotifications]);

  const connect = useCallback(() => {
    if (!token) {
      console.warn('Pas de token, impossible de se connecter au stream de notifications');
      return;
    }
    getSingletonEventSource();
  }, [token]);

  const disconnect = useCallback(() => {
    // Ne fermer que si c'est le dernier subscriber
    if (subscriberCount <= 1) {
      closeSingletonConnection();
    }
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    // Mettre à jour localement
    sharedNotifications = sharedNotifications.map(notif =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    );
    setNotifications([...sharedNotifications]);
    notifySubscribers();
    
    // Mettre à jour dans la base de données
    if (token) {
      try {
        await fetch(`${API_CONFIG.BASE_URL}/admin/notifications/${notificationId}/read`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` },
        });
      } catch (error) {
        console.error('Erreur lors du marquage:', error);
      }
    }
  }, [token]);

  const markAllAsRead = useCallback(async () => {
    // Mettre à jour localement
    sharedNotifications = sharedNotifications.map(notif => ({ ...notif, read: true }));
    setNotifications([...sharedNotifications]);
    notifySubscribers();
    
    // Mettre à jour dans la base de données
    if (token) {
      try {
        await fetch(`${API_CONFIG.BASE_URL}/admin/notifications/read-all`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` },
        });
      } catch (error) {
        console.error('Erreur lors du marquage:', error);
      }
    }
  }, [token]);

  const clearNotifications = useCallback(() => {
    sharedNotifications = [];
    setNotifications([]);
    notifySubscribers();
  }, []);

  const sendTestNotification = useCallback(async () => {
    try {
      await apiRequest('/admin/notifications/test', {
        method: 'POST'
      });
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de test:', error);
    }
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }, []);

  return {
    notifications,
    isConnected,
    connect,
    disconnect,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    sendTestNotification,
    requestNotificationPermission
  };
};
