// Mail clients ignore stylesheets and CSS variables, so mails are the one place in the app with inline CSS
// (exempt from the Tailwind-only rule, see CLAUDE.md). Colours mirror the light Lesson Notes tokens
// like src/features/social/slide-tokens.ts; mails stay light, Gmail and Apple Mail darken them on their own.
const C = { bg: "#eef0f3", surface: "#ffffff", ink: "#15171c", ink2: "#555b66", line: "#dadde3", accent: "#2a3fd6", hl: "#eef35c", ok: "#1b7340", bad: "#b3261e" };

const FONT = "font-family:'IBM Plex Sans',Arial,Helvetica,sans-serif;";
const DISPLAY = "font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;";

export const S = {
  body: `margin:0;padding:0;background:${C.bg};`,
  outer: `width:100%;background:${C.bg};`,
  card: `width:100%;max-width:600px;background:${C.surface};border:1px solid ${C.line};border-radius:12px;`,
  cell: `padding:28px 28px 8px;${FONT}color:${C.ink};font-size:16px;line-height:1.6;`,
  label: `${FONT}font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:${C.ink2};margin:0 0 6px;`,
  h1: `${DISPLAY}font-size:26px;line-height:1.15;font-weight:800;margin:0 0 16px;color:${C.ink};`,
  h2: `${DISPLAY}font-size:20px;line-height:1.2;font-weight:700;margin:24px 0 10px;color:${C.ink};`,
  p: `margin:0 0 14px;`,
  wrong: `margin:0 0 4px;color:${C.bad};text-decoration:line-through;font-size:18px;`,
  right: `margin:0 0 16px;font-size:18px;font-weight:700;`,
  hl: `background:${C.hl};color:${C.ink};padding:0 4px;`,
  word: `margin:0 0 10px;`,
  muted: `color:${C.ink2};font-size:14px;`,
  button: `display:inline-block;background:${C.accent};color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px;${FONT}`,
  link: `color:${C.accent};`,
  footer: `padding:16px 28px 28px;${FONT}color:${C.ink2};font-size:13px;line-height:1.5;`,
  answer: `margin:24px 0 0;padding-top:12px;border-top:1px solid ${C.line};color:${C.ink2};font-size:14px;`,
  preheader: "display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;",
} as const;
