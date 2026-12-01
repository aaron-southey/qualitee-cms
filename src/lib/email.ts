import type { ContactData } from './contact-schema';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const nl2br = (s: string) => escapeHtml(s).replace(/\r?\n/g, '<br>');

/** Strip CR/LF so user input can never inject email headers via the subject. */
export const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

function rows(d: ContactData): [string, string][] {
  return [
    ['Name', d.name],
    ['Email', d.email],
    ['Company', d.company],
    ['Phone', d.phone || '—'],
    ['Service', d.service],
    ['Timeline', d.timeline || '—'],
  ];
}

export function enquiryEmail(d: ContactData) {
  const subject = oneLine(`New enquiry: ${d.name} (${d.company}) – ${d.service}`);
  const text = `${rows(d)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n\nMessage:\n${d.message}`;
  const html = `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;color:#0f2a33">${rows(
    d,
  )
    .map(
      ([k, v]) =>
        `<tr><td style="font-weight:bold;vertical-align:top">${k}</td><td>${escapeHtml(v)}</td></tr>`,
    )
    .join(
      '',
    )}</table><p style="font-family:Arial,sans-serif;font-size:14px;color:#0f2a33"><strong>Message</strong><br>${nl2br(d.message)}</p>`;
  return { subject, text, html };
}

export function autoReplyEmail(
  d: ContactData,
  opts: { businessName: string; responseTime: string; siteUrl: string },
) {
  const first = escapeHtml(d.name.split(/\s+/)[0] ?? d.name);
  const subject = `Thanks for getting in touch with ${opts.businessName}`;
  const text = `Hi ${d.name.split(/\s+/)[0]},

Thanks for contacting ${opts.businessName}. ${opts.responseTime}.

Here is a copy of your message:

${d.message}

Best wishes,
${opts.businessName}
${opts.siteUrl}`;
  const html = `<!doctype html><html lang="en-GB"><body style="margin:0;background:#fbfaf7;padding:24px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #d5dedd;border-radius:12px;font-family:Arial,Helvetica,sans-serif;color:#0f2a33">
<tr><td style="background:#0f2a33;border-radius:12px 12px 0 0;padding:20px 28px;color:#f3f7f6;font-family:Georgia,serif;font-size:22px;font-weight:bold">${escapeHtml(opts.businessName)}</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6">
<p style="margin:0 0 16px">Hi ${first},</p>
<p style="margin:0 0 16px">Thanks for getting in touch. ${escapeHtml(opts.responseTime)}.</p>
<p style="margin:0 0 8px;color:#4a5d63">Here is a copy of your message:</p>
<blockquote style="margin:0 0 20px;padding:12px 16px;border-left:3px solid #1a5f66;background:#eef3f2;color:#0f2a33">${nl2br(d.message)}</blockquote>
<p style="margin:0">Best wishes,<br>${escapeHtml(opts.businessName)}</p>
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #d5dedd;font-size:12px;color:#4a5d63">AI speed. Expert judgement. · <a href="${escapeHtml(opts.siteUrl)}" style="color:#1a5f66">${escapeHtml(opts.siteUrl.replace(/^https?:\/\//, ''))}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
