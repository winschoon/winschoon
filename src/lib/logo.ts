import { z } from 'zod';

const assetUrl = z.string().refine(s => s.startsWith('/__l5e/assets-v1/') || /^\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.png$/.test(s));
const vectorUrl = z.string().refine(s => {
  if (assetUrl.safeParse(s).success) return true;
  if (!s.startsWith('data:image/svg+xml;charset=utf-8,')) return false;
  try { safeLogoSvg(decodeURIComponent(s.split(',').slice(1).join(','))); return true; } catch { return false; }
});
export const vectorPackSchema = z.object({ markLight: z.string().max(40000), markDark: z.string().max(40000), lockupLight: z.string().max(40000), lockupDark: z.string().max(40000) });
export const logoPackSchema = z.object({ markLight: vectorUrl, markDark: vectorUrl, lockupLight: vectorUrl, lockupDark: vectorUrl, png: assetUrl });
export type LogoPack = z.infer<typeof logoPackSchema>;
export function logoPack(value: unknown): LogoPack | null {
  const parsed = logoPackSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
// Generated typography sometimes adds letter-spacing; normalize it to the app's zero-spacing rule.
// This does not expand the passive SVG allowlist or permit scripts/styles/links.
export function cleanGeneratedLogoSvg(input: string) {
  return safeLogoSvg(input.replace(/\s+letter-spacing\s*=\s*("[^"]*"|'[^']*')/g, ''));
}
// Deliberately accept only passive geometry, never scripts, links, images or CSS.
export function safeLogoSvg(input: string): string {
  if (input.length > 40000 || /<!|<\?|url\s*\(|@|javascript:|data:/i.test(input)) throw new Error('Ongeldig SVG-logo');
  const tags = input.match(/<[^>]+>/g) ?? [];
  if (!/^<svg\s/.test(input.trim()) || !input.trim().endsWith('</svg>') || !tags.length) throw new Error('Ongeldig SVG-logo');
  for (const tag of tags) {
    if (!/^<\/?(?:svg|g|path|circle|ellipse|rect|line|polyline|polygon|text)\b/.test(tag)) throw new Error('Alleen veilige SVG-vormen zijn toegestaan');
    const remainder = tag.replace(/^<\/?\w+/, '').replace(/\/?\s*>$/, '');
    const attrs = [...remainder.matchAll(/([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g)];
    if (remainder.replace(/([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g, '').trim()) throw new Error('Ongeldige SVG-attributen');
    for (const a of attrs) if (!/^(xmlns|viewBox|width|height|d|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|fill-rule|clip-rule|transform|cx|cy|r|rx|ry|x|y|x1|y1|x2|y2|points|opacity|font-family|font-size|font-weight|font-style|text-anchor)$/.test(a[1] ?? '')) throw new Error('Onveilig SVG-attribuut');
  }
  if (!/viewBox=["']0 0 [\d.]+ [\d.]+["']/.test(input)) throw new Error('SVG-afmetingen ontbreken');
  return input;
}