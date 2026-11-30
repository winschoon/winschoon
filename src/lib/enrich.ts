import { CJ_MIN_PHYSICAL_PRICE_CENTS } from './cj';
export const TEXT_PENDING_NOTE = 'tekst nog verbeteren';
const BRANDS = /\b(nike|adidas|puma|reebok|disney|marvel|pokemon|pokémon|lego|gucci|prada|chanel|louis\s?vuitton|rolex|apple|iphone|samsung|xiaomi|huawei|sony|philips|ikea|barbie|hello\s?kitty|star\s?wars|harry\s?potter)\b/gi;
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu;
/** Title max 100 chars, no brand names or emoji, cut on a word boundary. */
export function cleanTitle(title: string, max = 100) {
  const t = title.replace(EMOJI, '').replace(BRANDS, '').replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').replace(/^[\s\-–,]+|[\s\-–,]+$/g, '').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1), i = cut.lastIndexOf(' ');
  return (i > 20 ? cut.slice(0, i) : t.slice(0, max)).trim();
}
export function clip(text: string, max: number) { const t = text.replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; const cut = t.slice(0, max - 1); const i = cut.lastIndexOf(' '); return (i > 40 ? cut.slice(0, i) : cut).trim() + '…'; }
/** Price ends on .95; physical products are at least €15 incl. shipping. */
export function shopPrice(cents: number, physical: boolean) {
  const base = Math.max(physical ? CJ_MIN_PHYSICAL_PRICE_CENTS : 0, Math.round(cents));
  if (base <= 0) return 0;
  return Math.ceil((base - 95) / 100) * 100 + 95;
}
export type ProductTexts = { short: string; full: string };
export function composeDescription(t: ProductTexts) { return `${clip(t.short, 300)}\n\n${t.full.trim()}`.slice(0, 2000); }
/** Sober template from supplier facts only, used when AI is unavailable. */
export function templateTexts(p: { title: string; supplierText?: string | null; material?: string | null; size?: string | null; included?: string | null; days?: number | null; physical: boolean }): ProductTexts {
  const facts = (p.supplierText ?? '').replace(/<[^>]*>/g, ' ').replace(EMOJI, '').replace(/\s+/g, ' ').trim();
  const short = clip(facts ? `${p.title}. ${facts}` : p.title, 300);
  const lines = [
    p.material ? `Materiaal: ${p.material}` : null,
    p.size ? `Afmeting: ${p.size}` : null,
    `Inbegrepen: ${p.included || `1 × ${p.title}`}`,
    p.physical ? `Levering en verzending\nLevertijd volgens leverancier: ${p.days ? `ongeveer ${p.days} werkdagen` : 'zie bevestiging'}.` : null,
  ].filter(Boolean);
  return { short, full: lines.join('\n') };
}
/** Product id from a CJ Dropshipping product URL (…-p-<id>.html or ?pid=<id>). */
export function cjPidFromUrl(url: string) {
  let u: URL; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:' || !(u.hostname === 'cjdropshipping.com' || u.hostname.endsWith('.cjdropshipping.com'))) return null;
  const id = u.searchParams.get('pid') ?? u.searchParams.get('id') ?? /-p-([A-Za-z0-9-]{8,64})\.html$/.exec(u.pathname)?.[1] ?? null;
  return id && /^[A-Za-z0-9-]{8,64}$/.test(id) ? id : null;
}
