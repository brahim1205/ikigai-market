import axios from 'axios';
import { config } from '../config';

/**
 * Envoi d'emails et de SMS via l'API Brevo (https://developers.brevo.com).
 * Sans BREVO_API_KEY, les envois sont ignorés (journalisés) : utile en local et en CI.
 */
const API = 'https://api.brevo.com/v3';
/** Brevo accepte 2000 destinataires par requête ; on reste bien en dessous. */
const BATCH_SIZE = 500;

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface PersonalizedEmail extends EmailRecipient {
  /** Contenu propre à ce destinataire (ex. lien de désinscription) */
  htmlContent: string;
  textContent?: string;
}

const headers = () => ({ 'api-key': config.brevo.apiKey, 'Content-Type': 'application/json', accept: 'application/json' });

/** « 77 123 45 67 », « +221771234567 » ou « 00221… » → « 221771234567 » (numéros sénégalais par défaut). */
export function toInternationalPhone(phone: string): string | null {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9 && /^[37]/.test(digits)) digits = `221${digits}`;
  return digits.length >= 6 && digits.length <= 15 ? digits : null;
}

export class BrevoService {
  static isConfigured(): boolean {
    return Boolean(config.brevo.apiKey);
  }

  private static sender() {
    return { email: config.brevo.senderEmail, name: config.brevo.senderName };
  }

  static async sendEmail(params: { to: EmailRecipient[]; subject: string; htmlContent: string; textContent?: string; tags?: string[] }) {
    if (!this.isConfigured()) {
      console.warn(`[Brevo] BREVO_API_KEY absente : email « ${params.subject} » non envoyé`);
      return { sent: 0, skipped: true };
    }
    await axios.post(
      `${API}/smtp/email`,
      { sender: this.sender(), to: params.to, subject: params.subject, htmlContent: params.htmlContent, textContent: params.textContent, tags: params.tags },
      { headers: headers(), timeout: 15000 }
    );
    return { sent: params.to.length, skipped: false };
  }

  /** Un email personnalisé par destinataire, envoyé par lots (messageVersions). */
  static async sendPersonalizedEmails(params: { subject: string; recipients: PersonalizedEmail[]; tags?: string[] }) {
    if (!this.isConfigured()) {
      console.warn(`[Brevo] BREVO_API_KEY absente : campagne « ${params.subject} » non envoyée`);
      return { sent: 0, failed: 0, skipped: true };
    }
    let sent = 0;
    let failed = 0;
    for (let i = 0; i < params.recipients.length; i += BATCH_SIZE) {
      const batch = params.recipients.slice(i, i + BATCH_SIZE);
      try {
        await axios.post(
          `${API}/smtp/email`,
          {
            sender: this.sender(),
            subject: params.subject,
            // Contenu par défaut exigé par l'API, remplacé par celui de chaque version
            htmlContent: batch[0].htmlContent,
            tags: params.tags,
            messageVersions: batch.map((r) => ({
              to: [{ email: r.email, ...(r.name ? { name: r.name } : {}) }],
              htmlContent: r.htmlContent,
              ...(r.textContent ? { textContent: r.textContent } : {}),
            })),
          },
          { headers: headers(), timeout: 30000 }
        );
        sent += batch.length;
      } catch (error) {
        failed += batch.length;
        console.error('[Brevo] Échec d’un lot de campagne :', BrevoService.describeError(error));
      }
    }
    return { sent, failed, skipped: false };
  }

  static async sendSms(params: { phone: string; content: string; type?: 'transactional' | 'marketing'; tag?: string }) {
    const recipient = toInternationalPhone(params.phone);
    if (!recipient) throw new Error('Numéro de téléphone invalide pour l’envoi de SMS');
    if (!this.isConfigured()) {
      console.warn('[Brevo] BREVO_API_KEY absente : SMS non envoyé');
      return { sent: false, skipped: true };
    }
    await axios.post(
      `${API}/transactionalSMS/send`,
      {
        sender: config.brevo.smsSender,
        recipient,
        content: params.content,
        type: params.type ?? 'transactional',
        ...(params.tag ? { tag: params.tag } : {}),
        unicodeEnabled: /[^\x00-\x7F]/.test(params.content),
      },
      { headers: headers(), timeout: 15000 }
    );
    return { sent: true, skipped: false };
  }

  /** Message d'erreur lisible, sans jamais inclure la clé API. */
  static describeError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as { code?: string; message?: string } | undefined;
      return `${error.response?.status ?? 'réseau'} ${data?.code ?? ''} ${data?.message ?? error.message}`.trim();
    }
    return error instanceof Error ? error.message : String(error);
  }
}
