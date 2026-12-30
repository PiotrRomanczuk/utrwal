import { esc } from "./escape";
import { S } from "./styles";

type Layout = { title: string; preheader: string; body: string; footer: string };

/** The 600 px table shell every mail uses; `body` and `footer` are already-escaped HTML. */
export function mailLayout({ title, preheader, body, footer }: Layout): string {
  return `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="${S.body}">
<div style="${S.preheader}">${esc(preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="${S.outer}"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" cellpadding="0" cellspacing="0" style="${S.card}">
<tr><td style="${S.cell}">${body}</td></tr>
<tr><td style="${S.footer}">${footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

/** Links that point back to the site carry where the visit came from, so sign-ups and visits can be counted. */
export function withUtm(url: string, campaign: string): string {
  const parsed = new URL(url);
  parsed.searchParams.set("utm_source", "newsletter");
  parsed.searchParams.set("utm_medium", "email");
  parsed.searchParams.set("utm_campaign", campaign);
  return parsed.toString();
}
