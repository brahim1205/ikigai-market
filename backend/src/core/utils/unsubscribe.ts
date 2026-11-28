import crypto from 'crypto';
import { config } from '../config';

/** Jeton de désinscription propre à une adresse (HMAC) : impossible à fabriquer sans la clé serveur. */
export function unsubscribeToken(email: string): string {
  return crypto
    .createHmac('sha256', config.encryption.key || 'dev-unsubscribe-key')
    .update(`newsletter-unsubscribe:${email.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 32);
}

export function isValidUnsubscribeToken(email: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(email));
  const given = Buffer.from(String(token));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/** Page du site où l'abonné confirme sa désinscription (un clic, pas d'action au simple chargement). */
export function unsubscribeUrl(email: string): string {
  const base = config.frontendUrl.replace(/\/$/, '');
  return `${base}/desinscription?email=${encodeURIComponent(email)}&token=${unsubscribeToken(email)}`;
}
