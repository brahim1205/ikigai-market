import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { initializeSettingsService, getSettingsService } from '@/services/settingsService';

export function useAdminSettings() {
  const { accessToken } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Initialize the settings service
  useEffect(() => {
    if (accessToken) {
      initializeSettingsService(
        () => accessToken,
        () => null,
        async () => {
          // Refresh token logic handled by auth store
          return { error: null };
        }
      );
    }
  }, [accessToken]);

  const showSuccess = useCallback((message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 3000);
  }, []);

  const showError = useCallback((message: string) => {
    setError(message);
    setTimeout(() => setError(null), 5000);
  }, []);

  const getSettings = useCallback(async () => {
    try {
      setLoading(true);
      const service = getSettingsService();
      const [storeSettings, paymentSettings] = await Promise.all([
        service.getStoreSettings().catch(() => null),
        service.getPaymentSettings().catch(() => null)
      ]);
      return { storeSettings, paymentSettings };
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des paramètres');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateStoreSettings = useCallback(async (settings: any) => {
    try {
      setLoading(true);
      const service = getSettingsService();
      await service.updateStoreSettings(settings);
      showSuccess('Paramètres boutique sauvegardés avec succès !');
      return true;
    } catch (err: any) {
      showError(err.message || 'Erreur lors de la sauvegarde');
      return false;
    } finally {
      setLoading(false);
    }
  }, [showSuccess, showError]);

  const updatePaymentSettings = useCallback(async (settings: any) => {
    try {
      setLoading(true);
      const service = getSettingsService();
      await service.updatePaymentSettings(settings);
      showSuccess('Paramètres de paiement sauvegardés avec succès !');
      return true;
    } catch (err: any) {
      showError(err.message || 'Erreur lors de la sauvegarde');
      return false;
    } finally {
      setLoading(false);
    }
  }, [showSuccess, showError]);

  const updatePreferences = useCallback(async (settings: any) => {
    try {
      setLoading(true);
      const service = getSettingsService();
      await service.updateAdminPreferences(settings);
      showSuccess('Préférences sauvegardées avec succès !');
      return true;
    } catch (err: any) {
      showError(err.message || 'Erreur lors de la sauvegarde');
      return false;
    } finally {
      setLoading(false);
    }
  }, [showSuccess, showError]);

  return {
    loading,
    error,
    success,
    getSettings,
    updateStoreSettings,
    updatePaymentSettings,
    updatePreferences,
    showSuccess,
    showError
  };
}
