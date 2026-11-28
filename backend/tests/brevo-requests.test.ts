import axios from 'axios';

jest.mock('axios');
jest.mock('../src/core/config', () => ({
  config: {
    frontendUrl: 'https://ikigaimarketsn.com',
    brevo: { apiKey: 'cle-test', senderEmail: 'ikigaimarket01@gmail.com', senderName: 'IKIGAÏ Market', smsSender: 'IKIGAI' },
  },
}));

// eslint-disable-next-line import/first
import { BrevoService } from '../src/core/services/brevoService';

const post = axios.post as jest.Mock;

describe('Requêtes envoyées à Brevo', () => {
  beforeEach(() => post.mockReset().mockResolvedValue({ data: { messageId: 'x' } }));

  it('SMS : endpoint /transactionalSMS/send, expéditeur et numéro international', async () => {
    await BrevoService.sendSms({ phone: '77 123 45 67', content: 'Code 123456', tag: 'password-reset' });
    const [url, body, options] = post.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/transactionalSMS/send');
    expect(body).toMatchObject({ sender: 'IKIGAI', recipient: '221771234567', content: 'Code 123456', type: 'transactional', tag: 'password-reset', unicodeEnabled: false });
    expect(options.headers['api-key']).toBe('cle-test');
  });

  it('email : expéditeur configuré et destinataire', async () => {
    await BrevoService.sendEmail({ to: [{ email: 'a@b.sn', name: 'Awa' }], subject: 'Sujet', htmlContent: '<p>x</p>' });
    const [url, body] = post.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(body).toMatchObject({ sender: { email: 'ikigaimarket01@gmail.com', name: 'IKIGAÏ Market' }, to: [{ email: 'a@b.sn', name: 'Awa' }], subject: 'Sujet' });
  });

  it('campagne : une version personnalisée par abonné, par lots de 500', async () => {
    const recipients = Array.from({ length: 1201 }, (_, i) => ({ email: `u${i}@b.sn`, htmlContent: `<p>${i}</p>` }));
    const result = await BrevoService.sendPersonalizedEmails({ subject: 'Promo', recipients });
    expect(post).toHaveBeenCalledTimes(3);
    expect(post.mock.calls[0][1].messageVersions).toHaveLength(500);
    expect(post.mock.calls[2][1].messageVersions[0]).toEqual({ to: [{ email: 'u1000@b.sn' }], htmlContent: '<p>1000</p>' });
    expect(result).toEqual({ sent: 1201, failed: 0, skipped: false });
  });

  it('campagne : un lot refusé est compté en échec sans bloquer les autres', async () => {
    post.mockRejectedValueOnce(new Error('refus')).mockResolvedValue({ data: {} });
    (axios.isAxiosError as unknown as jest.Mock) = jest.fn(() => false);
    const recipients = Array.from({ length: 600 }, (_, i) => ({ email: `u${i}@b.sn`, htmlContent: 'x' }));
    const result = await BrevoService.sendPersonalizedEmails({ subject: 'Promo', recipients });
    expect(result).toEqual({ sent: 100, failed: 500, skipped: false });
  });
});
