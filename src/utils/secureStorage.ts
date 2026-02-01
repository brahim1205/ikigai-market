// =============================================================================
// SÉCURITÉ - UTILITAIRES DE STOCKAGE SÉCURISÉ LOCALSTORAGE (FRONTEND)
// =============================================================================
// Version adaptée pour le frontend React avec SubtleCrypto (API native du navigateur)
// pour éviter les problèmes de compatibilité.

/**
 * Clé secrète pour signer les données
 * En production, cette clé devrait être dérivée et stockée de manière plus sécurisée
 */
const STORAGE_KEY = 'ikigai-market-secure-storage-key-2024';

export interface SignedData<T> {
  payload: T;
  signature: string;
  timestamp: number;
}

export interface SecureStorageResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Variable pour cacher la clé en mémoire
let _cryptoKey: CryptoKey | null = null;

/**
 * Obtient ou crée la clé crypto
 */
async function getCryptoKey(): Promise<CryptoKey> {
  if (_cryptoKey) return _cryptoKey;
  
  // Encoder la clé secrète
  const encoder = new TextEncoder();
  const keyData = encoder.encode(STORAGE_KEY);
  
  // Dériver une clé HMAC
  _cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  
  return _cryptoKey;
}

/**
 * Calcule la signature HMAC d'un payload
 */
async function computeSignature(payload: string): Promise<string> {
  const key = await getCryptoKey();
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  
  const signature = await crypto.subtle.sign('HMAC', key, data);
  
  // Convertir en base64url pour stockage compact
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Vérifie la signature HMAC d'un payload
 */
async function verifySignature(payload: string, signature: string): Promise<boolean> {
  try {
    const key = await getCryptoKey();
    
    // Convertir base64url vers Uint8Array
    const base64 = signature.replace(/-/g, '+').replace(/_/g, '/');
    const signatureBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    
    const encoder = new TextEncoder();
    const data = encoder.encode(payload);
    
    return await crypto.subtle.verify('HMAC', key, signatureBytes, data);
  } catch {
    return false;
  }
}

/**
 * Stocke des données de manière sécurisée dans localStorage
 */
export async function secureSet<T>(key: string, data: T, ttlMs?: number): Promise<SecureStorageResult<T>> {
  try {
    if (typeof window === 'undefined') {
      return { success: false, error: 'window is not defined' };
    }

    const timestamp = Date.now();
    
    // Si TTL est spécifié, ajouter l'expiration
    const dataWithMeta = ttlMs 
      ? { data, timestamp, expiresAt: timestamp + ttlMs }
      : { data, timestamp };

    const payload = JSON.stringify(dataWithMeta);
    const signature = await computeSignature(payload);

    const signedData: SignedData<typeof dataWithMeta> = {
      payload: dataWithMeta,
      signature,
      timestamp,
    };

    localStorage.setItem(key, JSON.stringify(signedData));
    return { success: true, data };
  } catch (error: any) {
    console.error(`Erreur lors du stockage sécurisé de ${key}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Récupère des données sécurisées depuis localStorage
 */
export async function secureGet<T>(key: string): Promise<SecureStorageResult<T>> {
  try {
    if (typeof window === 'undefined') {
      return { success: false, error: 'window is not defined' };
    }

    const stored = localStorage.getItem(key);
    if (!stored) {
      return { success: false, error: 'Clé non trouvée' };
    }

    const signedData: SignedData<any> = JSON.parse(stored);
    
    // Vérifier l'expiration si présente
    if (signedData.payload.expiresAt && Date.now() > signedData.payload.expiresAt) {
      localStorage.removeItem(key);
      return { success: false, error: 'Données expirées' };
    }

    // Vérifier la signature
    const payloadString = JSON.stringify(signedData.payload);
    const isValid = await verifySignature(payloadString, signedData.signature);
    
    if (!isValid) {
      // Signature invalide - données potentiellement falsifiées
      console.warn(`⚠️ Tentative de falsification détectée pour ${key}`);
      localStorage.removeItem(key);
      return { success: false, error: 'Signature invalide - données supprimées' };
    }

    return { success: true, data: signedData.payload.data };
  } catch (error: any) {
    console.error(`Erreur lors de la récupération sécurisée de ${key}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Supprime des données du localStorage
 */
export function secureRemove(key: string): boolean {
  try {
    if (typeof window === 'undefined') {
      return false;
    }
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * Vérifie l'intégrité des données sans les récupérer
 */
export async function checkIntegrity(key: string): Promise<{ valid: boolean; expired: boolean }> {
  try {
    if (typeof window === 'undefined') {
      return { valid: false, expired: false };
    }

    const stored = localStorage.getItem(key);
    if (!stored) {
      return { valid: false, expired: false };
    }

    const signedData: SignedData<any> = JSON.parse(stored);
    
    // Vérifier l'expiration
    if (signedData.payload.expiresAt && Date.now() > signedData.payload.expiresAt) {
      return { valid: false, expired: true };
    }

    // Vérifier la signature
    const payloadString = JSON.stringify(signedData.payload);
    const isValid = await verifySignature(payloadString, signedData.signature);
    
    return { valid: isValid, expired: false };
  } catch {
    return { valid: false, expired: false };
  }
}

/**
 * Nettoie les données expirées
 */
export async function cleanupExpired(maxItems: number = 50): Promise<number> {
  try {
    if (typeof window === 'undefined') {
      return 0;
    }

    let cleaned = 0;
    const keys = Object.keys(localStorage);
    let checked = 0;

    for (const key of keys) {
      if (checked >= maxItems) break;
      
      const { expired } = await checkIntegrity(key);
      if (expired) {
        localStorage.removeItem(key);
        cleaned++;
      }
      checked++;
    }

    return cleaned;
  } catch {
    return 0;
  }
}

// Hook React pour utiliser le stockage sécurisé
import { useState, useEffect, useCallback } from 'react';

export function useSecureStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);

  // Charger les données au montage
  useEffect(() => {
    const loadData = async () => {
      const result = await secureGet<T>(key);
      if (result.success && result.data !== undefined) {
        setStoredValue(result.data);
      }
      setIsLoaded(true);
    };
    loadData();
  }, [key]);

  // Fonction pour définir les données
  const setValue = useCallback(async (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      await secureSet(key, valueToStore);
      setStoredValue(valueToStore);
    } catch (error) {
      console.error(`Erreur lors du stockage sécurisé de ${key}:`, error);
    }
  }, [key, storedValue]);

  // Fonction pour supprimer
  const removeValue = useCallback(() => {
    secureRemove(key);
    setStoredValue(initialValue);
  }, [key, initialValue]);

  return { storedValue, setValue, removeValue, isLoaded };
}

// Export par défaut avec toutes les fonctions
export default {
  set: secureSet,
  get: secureGet,
  remove: secureRemove,
  checkIntegrity,
  cleanupExpired,
  useSecureStorage,
};
