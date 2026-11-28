import { toInternationalPhone, BrevoService } from '../src/core/services/brevoService';
import { campaignEmail, escapeHtml, absoluteUrl } from '../src/core/services/emailTemplates';
import { isValidUnsubscribeToken, unsubscribeToken, unsubscribeUrl } from '../src/core/utils/unsubscribe';

describe('Brevo : numéros de téléphone', () => {
  it('ajoute l’indicatif du Sénégal aux numéros locaux', () => {
    expect(toInternationalPhone('77 123 45 67')).toBe('221771234567');
    expect(toInternationalPhone('338001122')).toBe('221338001122');
  });

  it('garde les numéros déjà internationaux', () => {
    expect(toInternationalPhone('+221 77 123 45 67')).toBe('221771234567');
    expect(toInternationalPhone('00221771234567')).toBe('221771234567');
    expect(toInternationalPhone('+33612345678')).toBe('33612345678');
  });

  it('refuse un numéro inexploitable', () => {
    expect(toInternationalPhone('12')).toBeNull();
  });
});

describe('Brevo : sans clé API', () => {
  it('n’envoie rien et le signale, sans erreur', async () => {
    expect(BrevoService.isConfigured()).toBe(false);
    await expect(BrevoService.sendEmail({ to: [{ email: 'a@b.sn' }], subject: 'x', htmlContent: '<p>x</p>' })).resolves.toEqual({ sent: 0, skipped: true });
    await expect(BrevoService.sendSms({ phone: '771234567', content: 'x' })).resolves.toEqual({ sent: false, skipped: true });
  });
});

describe('Désinscription newsletter', () => {
  it('accepte uniquement le jeton de la bonne adresse', () => {
    const token = unsubscribeToken('Awa@Example.com');
    expect(isValidUnsubscribeToken('awa@example.com', token)).toBe(true);
    expect(isValidUnsubscribeToken('autre@example.com', token)).toBe(false);
    expect(isValidUnsubscribeToken('awa@example.com', 'faux')).toBe(false);
  });

  it('pointe vers la page de confirmation du site', () => {
    expect(unsubscribeUrl('a+b@c.sn')).toMatch(/\/desinscription\?email=a%2Bb%40c\.sn&token=[0-9a-f]{32}$/);
  });
});

describe('Modèle d’email de campagne', () => {
  it('échappe le contenu saisi dans l’admin et inclut la désinscription', () => {
    const html = campaignEmail({ title: 'Promo <b>', content: 'Ligne 1\n\n<script>x</script>', ctaUrl: absoluteUrl('/promotions'), unsubscribeUrl: 'https://x/desinscription' });
    expect(html).toContain('Promo &lt;b&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('https://x/desinscription');
    expect(html).toMatch(/href="https?:\/\/[^"]+\/promotions"/);
  });

  it('échappe les caractères HTML', () => {
    expect(escapeHtml(`a&b<c>"d'`)).toBe('a&amp;b&lt;c&gt;&quot;d&#39;');
  });
});
