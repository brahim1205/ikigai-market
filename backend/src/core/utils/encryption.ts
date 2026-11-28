import CryptoJS from 'crypto-js';
import { config } from '../config';

export class Encryption {
  private static readonly ALGORITHM = 'AES';
  private static readonly KEY_SIZE = 256;
  private static readonly ITERATIONS = 10000;

  /**
   * Chiffre une donnée sensible
   */
  static encrypt(text: string): string {
    try {
      const key = CryptoJS.PBKDF2(config.encryption.key, config.encryption.salt, {
        keySize: this.KEY_SIZE / 32,
        iterations: this.ITERATIONS,
      });

      const encrypted = CryptoJS.AES.encrypt(text, key.toString(), {
        iv: CryptoJS.lib.WordArray.random(16),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      return encrypted.toString();
    } catch (error) {
      throw new Error('Erreur lors du chiffrement');
    }
  }

  /**
   * Déchiffre une donnée sensible
   */
  static decrypt(encryptedText: string): string {
    try {
      const key = CryptoJS.PBKDF2(config.encryption.key, config.encryption.salt, {
        keySize: this.KEY_SIZE / 32,
        iterations: this.ITERATIONS,
      });

      const decrypted = CryptoJS.AES.decrypt(encryptedText, key.toString(), {
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error('Erreur lors du déchiffrement');
    }
  }

  /**
   * Crée un hash pour la recherche (non réversible)
   */
  static hashForSearch(text: string): string {
    return CryptoJS.SHA256(text.toLowerCase().trim()).toString();
  }

  /**
   * Vérifie si un texte correspond à un hash
   */
  static verifyHash(text: string, hash: string): boolean {
    return this.hashForSearch(text) === hash;
  }
}
