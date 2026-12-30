/**
 * The public demo student opened from the landing page. Real tokens are random
 * (see tokens.ts), so this fixed value can never collide with one. Nothing a demo
 * visitor does is saved, so visitors never see each other's answers.
 */
export const DEMO_TOKEN = "demo";
export const DEMO_HREF = `/u/${DEMO_TOKEN}`;

export function isDemoToken(token: string): boolean {
  return token === DEMO_TOKEN;
}
