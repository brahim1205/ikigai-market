import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../lib/apiClient';
import { useAuthStore } from '../store/useAuthStore';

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
const getSingletonEventSource = (token: string, onMessage?: (notification: NotificationData) => void): EventSource | null => {
  if (sharedEventSource && sharedEventSource.readyState === EventSource.OPEN) {
    return sharedEventSource;
  }

  // Fermer l'ancienne connexion si elle existe
  if (sharedEventSource) {
    sharedEventSource.close();
    sharedEventSource = null;
  }

  if (!token) {
    return null;
  }

  const baseUrl = (import.meta.env?.VITE_API_BASE_URL as string) || 
                  (process.env?.VITE_API_BASE_URL as string) ||
                  'https://ikiga-market-backend-6a6e.onrender.com/api/v1';
  
  const es = new EventSource(`${baseUrl}/admin/notifications/stream?token=${encodeURIComponent(token)}`);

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
    // Ne pas tenter de reconnecter automatiquement - le composant gérera la reconnexion
  };

  sharedEventSource = es;
  return es;
};

const closeSingletonConnection = () => {
  if (sharedEventSource) {
    sharedEventSource.close();
    sharedEventSource = null;
    sharedIsConnected = false;
    notifySubscribers();
  }
};

// Fonction utilitaire pour jouer un son de notification
const playNotificationSound = () => {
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

    // Se connecter au singleton si pas déjà fait
    if (token && !sharedEventSource) {
      getSingletonEventSource(token);
    }

    return () => {
      subscriberCount--;
      window.removeEventListener('notifications-updated', handleUpdate as EventListener);
      
      // Ne fermer la connexion que si c'était le dernier subscriber
      if (subscriberCount === 0) {
        closeSingletonConnection();
      }
    };
  }, [token]);

  const connect = useCallback(() => {
    if (!token) {
      console.warn('Pas de token, impossible de se connecter au stream de notifications');
      return;
    }
    getSingletonEventSource(token);
  }, [token]);

  const disconnect = useCallback(() => {
    // Ne fermer que si c'est le dernier subscriber
    if (subscriberCount <= 1) {
      closeSingletonConnection();
    }
  }, []);

  const markAsRead = useCallback((notificationId: string) => {
    sharedNotifications = sharedNotifications.map(notif =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    );
    setNotifications([...sharedNotifications]);
    notifySubscribers();
  }, []);

  const markAllAsRead = useCallback(() => {
    sharedNotifications = sharedNotifications.map(notif => ({ ...notif, read: true }));
    setNotifications([...sharedNotifications]);
    notifySubscribers();
  }, []);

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
