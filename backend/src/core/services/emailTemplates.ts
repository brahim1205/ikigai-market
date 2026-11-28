// Modèles d'emails (HTML en tableaux et styles en ligne : compatibles avec les messageries).
import { config } from '../config';

export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Texte brut saisi dans l'admin → paragraphes HTML (retours à la ligne conservés). */
const toParagraphs = (text: string): string =>
  escapeHtml(text.trim())
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#44403c">${p.replace(/\n/g, '<br>')}</p>`)
    .join('');

function layout(body: string, footer: string): string {
  const site = config.frontendUrl;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IKIGAÏ Market</title></head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="padding:24px 32px;border-bottom:1px solid #f0efed">
<a href="${site}" style="text-decoration:none"><img src="${site}/logo.png" alt="IKIGAÏ Market" height="36" style="display:block;height:36px;border:0"></a>
</td></tr>
<tr><td style="padding:32px">${body}</td></tr>
</table>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;line-height:18px;color:#78716c;text-align:center">${footer}</p>
</td></tr></table>
</body></html>`;
}

const ADDRESS = 'IKIGAÏ Market · Cité Serigne Saliou, villa n° 47, Guédiawaye, Dakar · +221 78 715 28 18';

export function resetCodeEmail(name: string, code: string): string {
  const hello = name ? `Bonjour ${escapeHtml(name.split(' ')[0])},` : 'Bonjour,';
  return layout(
    `<p style="margin:0 0 16px;font-size:16px;color:#1c1917">${hello}</p>
<p style="margin:0 0 24px;font-size:16px;line-height:24px;color:#44403c">Voici votre code pour choisir un nouveau mot de passe :</p>
<p style="margin:0 0 24px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#1c1917;text-align:center">${escapeHtml(code)}</p>
<p style="margin:0;font-size:14px;line-height:22px;color:#78716c">Il est valable 10 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message : votre mot de passe ne change pas.</p>`,
    ADDRESS
  );
}

export function campaignEmail(params: { title: string; content: string; ctaUrl?: string | null; unsubscribeUrl: string }): string {
  const cta = params.ctaUrl
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#fe7c04;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 28px;border-radius:999px">Découvrir l’offre</a></p>`
    : '';
  return layout(
    `<h1 style="margin:0 0 20px;font-size:24px;line-height:30px;color:#1c1917">${escapeHtml(params.title)}</h1>${toParagraphs(params.content)}${cta}`,
    `Vous recevez cet email car vous êtes inscrit à la newsletter IKIGAÏ Market.<br><a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#78716c">Se désinscrire</a><br>${ADDRESS}`
  );
}

/** Lien absolu vers la boutique pour un lien relatif saisi dans l'admin (« /promotions »). */
export const absoluteUrl = (link?: string | null): string | null => {
  if (!link) return null;
  if (/^https?:\/\//i.test(link)) return link;
  return `${config.frontendUrl.replace(/\/$/, '')}/${link.replace(/^\//, '')}`;
};
