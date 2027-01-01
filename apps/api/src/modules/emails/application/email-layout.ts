import { APP_NAME, type Locale } from '@cafe/shared';

/**
 * Khung thư: một bộ dữ liệu cho ra bản HTML và bản chữ. Dùng bảng và CSS viết thẳng trong thẻ vì Outlook bản cũ không
 * hiểu flex, Gmail bỏ `<style>` với một số tài khoản; `<style>` ở đây chỉ chỉnh thêm cho điện thoại. Không dùng ảnh.
 */
export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export const EmailTone = { ACTION: 'ACTION', ALERT: 'ALERT' } as const;
export type EmailTone = (typeof EmailTone)[keyof typeof EmailTone];

/** Chữ truyền vào là chữ thường, chưa escape, đã đúng ngôn ngữ người nhận. */
export interface EmailParts {
  locale: Locale;
  tagline: string;
  tone: EmailTone;
  badge: string;
  subject: string;
  /** Dòng xem trước trong hộp thư. */
  preheader: string;
  hello: string;
  intro: string;
  facts: readonly { label: string; value: string }[];
  button: { label: string; url: string };
  /** Câu mời sao chép địa chỉ của nút khi nút không nhấn được. */
  copyLink: string;
  /** Vì sao nhận thư. */
  why: string;
}

/** Màu theo docs/design/theme.md. Thư không đọc được biến CSS của web. */
const COLOR = {
  brand: '#8B3B22',
  canvas: '#FAF5EE',
  panel: '#F5EDE3',
  border: '#E6DACB',
  text: '#2E1510',
  muted: '#6E5A4E',
} as const;
const BADGE: Record<EmailTone, { background: string; text: string }> = {
  ACTION: { background: '#F6E4DA', text: '#6F2E1A' },
  ALERT: { background: '#FDF0D5', text: '#855000' },
};
const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
/** Lấp phần còn lại của dòng xem trước để hộp thư không kéo thêm chữ đầu thư vào. */
const PREHEADER_FILL = '&#847;&zwnj;&nbsp;'.repeat(60);

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** Mọi chữ lấy từ dữ liệu (tên người…) đi qua đây trước khi vào HTML. */
const esc = (value: string) => value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);

const table = (attrs: string, rows: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${attrs}>${rows}</table>`;

export const renderEmail = (parts: EmailParts): RenderedEmail => ({
  subject: parts.subject,
  html: toHtml(parts),
  text: toText(parts),
});

function toText({ subject, hello, intro, facts, button, why }: EmailParts): string {
  return [
    APP_NAME,
    '',
    subject,
    '',
    hello,
    intro,
    '',
    ...facts.map((fact) => `${fact.label}: ${fact.value}`),
    '',
    `${button.label}: ${button.url}`,
    '',
    why,
  ].join('\n');
}

function factsHtml(facts: EmailParts['facts']): string {
  const rows = facts.map(({ label, value }, i) => {
    const top = i > 0 ? 10 : 0;
    return `<tr><td class="k" valign="top" style="padding:${top}px 16px 0 0;${FONT}font-size:13px;line-height:20px;color:${COLOR.muted};white-space:nowrap;">${esc(label)}</td>
<td class="v" valign="top" style="padding:${top}px 0 0;${FONT}font-size:14px;line-height:20px;font-weight:600;color:${COLOR.text};word-break:break-word;">${esc(value)}</td></tr>`;
  });
  return table(
    `width="100%" style="margin:0 0 24px;background:${COLOR.panel};border-radius:12px;"`,
    `<tr><td style="padding:18px 20px;">${table('', rows.join('\n'))}</td></tr>`,
  );
}

function buttonHtml({ button, copyLink }: EmailParts): string {
  const url = esc(button.url);
  const html = table(
    'class="btn"',
    `<tr><td class="btn" align="center" bgcolor="${COLOR.brand}" style="border-radius:10px;"><a class="btn" href="${url}" style="display:inline-block;box-sizing:border-box;padding:13px 26px;${FONT}font-size:15px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;">${esc(button.label)}</a></td></tr>`,
  );
  return `${html}<p style="margin:16px 0 0;${FONT}font-size:12px;line-height:19px;color:${COLOR.muted};">${esc(copyLink)}<br><a href="${url}" style="color:${COLOR.brand};word-break:break-all;">${url}</a></p>`;
}

function toHtml(parts: EmailParts): string {
  const badge = BADGE[parts.tone];
  const pill = table(
    'style="margin:0 0 14px;"',
    `<tr><td bgcolor="${badge.background}" style="border-radius:20px;padding:4px 12px;${FONT}font-size:12px;line-height:18px;font-weight:600;color:${badge.text};">${esc(parts.badge)}</td></tr>`,
  );
  const card = `<td class="p" style="padding:32px;">
${pill}
<h1 class="h" style="margin:0 0 12px;${FONT}font-size:23px;line-height:31px;font-weight:700;color:${COLOR.text};">${esc(parts.subject)}</h1>
<p style="margin:0 0 22px;${FONT}font-size:15px;line-height:24px;color:${COLOR.text};">${esc(parts.hello)}<br>${esc(parts.intro)}</p>
${factsHtml(parts.facts)}
${buttonHtml(parts)}
</td>`;
  const body = `<tr><td class="p" style="padding:0 32px 16px;${FONT}font-size:16px;line-height:22px;font-weight:700;color:${COLOR.brand};">${esc(APP_NAME)}<br><span style="font-weight:400;font-size:12px;color:${COLOR.muted};">${esc(parts.tagline)}</span></td></tr>
<tr><td bgcolor="#ffffff" style="border-radius:16px;border:1px solid ${COLOR.border};">${table('width="100%"', `<tr>${card}</tr>`)}</td></tr>
<tr><td class="p" style="padding:18px 32px 0;${FONT}font-size:12px;line-height:19px;color:${COLOR.muted};">${esc(parts.why)}</td></tr>`;

  // `light only`: ứng dụng Gmail không tự đảo màu thư.
  return `<!DOCTYPE html>
<html lang="${parts.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(parts.subject)}</title>
<style>@media only screen and (max-width:480px){.p{padding-left:20px!important;padding-right:20px!important}.k,.v{display:block!important;white-space:normal!important}.v{padding-top:0!important}.btn{width:100%!important}.h{font-size:20px!important;line-height:28px!important}}</style></head>
<body style="margin:0;padding:0;background:${COLOR.canvas};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(parts.preheader)}${PREHEADER_FILL}</div>
${table(`width="100%" bgcolor="${COLOR.canvas}"`, `<tr><td align="center" style="padding:28px 12px;">${table('width="100%" style="max-width:600px;"', body)}</td></tr>`)}
</body></html>`;
}
