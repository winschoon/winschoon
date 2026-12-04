import { z } from 'zod';
export const CJ_DAILY_LIMIT = 10;
export const cjSettingsSchema = z.object({
  shopId: z.string().uuid(), enabled: z.boolean(), keywords: z.array(z.string().trim().min(1).max(80)).max(12), category_ids: z.array(z.string().trim().min(1).max(80)).max(12),
  daily_target: z.number().int().min(10).max(20).default(10),
  margin_multiplier: z.number().min(1).max(20).default(2.5), usd_to_eur: z.number().min(0).max(5), min_rating: z.number().min(0).max(5), max_delivery_days: z.number().int().min(1).max(25), min_stock: z.number().int().min(1).max(10000), prefer_eu: z.boolean(), auto_publish: z.boolean(), destination_country: z.string().regex(/^[A-Z]{2}$/),
}).refine(s => !s.enabled || (s.usd_to_eur > 0 && (s.keywords.length > 0 || s.category_ids.length > 0)), 'Vul zoekwoorden/categorieën en de USD/EUR-koers in.');
export function cjPrice(costUsd: number, shippingUsd: number, fx: number, multiplier = 2.5) {
  if (![costUsd, shippingUsd, fx, multiplier].every(Number.isFinite) || costUsd <= 0 || shippingUsd < 0 || fx <= 0 || multiplier < 1) throw new Error('Invalid price inputs');
  const end = (m: number) => Math.max(95, Math.ceil((costUsd + shippingUsd) * fx * m - 0.95 - 1e-9) * 100 + 95);
  const standard = end(multiplier);
  // Cheap items may use x2 so they stay competitive below €25.
  return standard < 2500 && multiplier > 2 ? end(2) : standard;
}
export function remainingCjQuota(count: number, target = CJ_DAILY_LIMIT) { return Math.max(0, Math.min(20, Math.max(10, target)) - count); }
export function physicalPublishable(p: {is_digital:boolean;cj_product_id:string|null;cj_variant_id:string|null;cj_verified_at:string|null;quality_checked_at:string|null;quality_reason:string|null}) { return p.is_digital || !!(p.cj_product_id && p.cj_variant_id && p.cj_verified_at && p.quality_checked_at && !p.quality_reason); }
export function exactCjLines(items:Array<{product_id:string;qty:number}>,products:Array<{id:string;is_digital:boolean;cj_product_id:string|null;cj_variant_id:string|null}>) {
  return items.flatMap(i=>{const p=products.find(p=>p.id===i.product_id);if(!p)throw new Error('Missing ordered product');if(p.is_digital)return [];if(!p.cj_product_id||!p.cj_variant_id)throw new Error('Missing exact CJ mapping');return [{vid:p.cj_variant_id,quantity:i.qty,storeLineItemId:p.id}];});
}
export function amsterdamDay(date = new Date()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(date); }
export const EU_COUNTRIES = new Set(['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE']);
export function forbiddenClaims(text: string) { return /\b(nike|adidas|disney|pokemon|pokémon|lego|gucci|rolex|apple|samsung|replica|counterfeit|cures?|cancer|weapon|firearm|pesticide|tobacco|vape)\b/i.test(text); }
export const CJ_MAX_WORKING_DAYS = 15;
export function deliveryLabel(origin: string | null, language: 'nl' | 'en' | 'ps' | 'fa' = 'nl', days?: number | null) {
  if (days !== undefined) {
    if (typeof days === 'number' && Number.isInteger(days) && days > 0 && days <= 365) {
      return { nl: `Verwachte levertijd: circa ${days} werkdagen`, en: `Estimated delivery: approximately ${days} working days`, ps: `د رسولو اټکلی وخت: شاوخوا ${days} کاري ورځې`, fa: `زمان تخمینی تحویل: حدود ${days} روز کاری` }[language];
    }
    return { nl: 'Levertijd wordt bevestigd', en: 'Delivery time to be confirmed', ps: 'د رسولو وخت به تایید شي', fa: 'زمان تحویل تأیید خواهد شد' }[language];
  }
  const eu = origin && EU_COUNTRIES.has(origin);
  const labels = eu
    ? { nl: 'Levertijd 3-7 werkdagen', en: 'Delivery in 3-7 working days', ps: 'د ۳-۷ کاری ورځو تحویلي', fa: 'تحویل در ۳-۷ روز کاری' }
    : { nl: 'Levertijd 7-15 werkdagen', en: 'Delivery in 7-15 working days', ps: 'د ۷-۱۵ کاری ورځو تحویلي', fa: 'تحویل در ۷-۱۵ روز کاری' };
  return labels[language];
}
/** Remove legacy delivery estimates only when a current per-product estimate is available. */
export function deliveryDescription(description: string | null, days: number | null | undefined) {
  if (!description || typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 365) return description;
  return description.replace(/(?:Opgegeven levertijd|Verwachte levertijd|Levertijd volgens leverancier|Expected delivery(?: time)?|Stated delivery(?: time)?|Delivery time according to (?:the )?supplier)\s*:[^\n.!?]*(?:[.!?]|$)/gi, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** Calendar days quoted by CJ converted to working days (5 per 7). */
export function workingDays(calendarDays: number) { return Math.ceil(calendarDays * 5 / 7); }
export function aboveMedian(value: number | null, values: number[]) { const v = values.filter(Number.isFinite).sort((a, b) => a - b); if (!v.length || value === null || !Number.isFinite(value)) return false; const high = v[Math.floor(v.length / 2)]; const low = v[Math.max(0, Math.ceil(v.length / 2) - 1)]; if (high === undefined || low === undefined) return false; return value >= (high + low) / 2; }
export function restrictedCategory(text: string) { return /\b(food|snack|candy|tea bags?|coffee beans?|supplements?|vitamins?|cosmetics?|makeup|lipstick|cream|serum|lotion|shampoo|perfume|medical|medicine|thermometer|blood pressure|massage gun|knife|knives|dagger|sword|gun|airsoft|taser|pepper spray|crossbow|lithium|battery|rechargeable|usb|charger|electric|electronic|bluetooth|led|wireless|plug)\b/i.test(text); }
export function qualityReasons(p: { title: string; popular: boolean; stock: number; days: number | null; price: number; image: string; forbidden: boolean }, settings: { min_stock: number; max_delivery_days: number }) {
  const reasons: string[] = [];
  if (!p.title || p.title.length > 70) reasons.push('Titel moet 1–70 tekens hebben');
  if (p.forbidden || forbiddenClaims(p.title)) reasons.push('Verboden product of merkaanspraak');
  if (!p.popular) reasons.push('Minder populair dan de mediaan van de zoekresultaten');
  if (p.stock < settings.min_stock) reasons.push('Onvoldoende voorraad');
  if (p.days === null || p.days > settings.max_delivery_days) reasons.push(`Levertijd ontbreekt of is langer dan ${settings.max_delivery_days} werkdagen`);
  if (!p.image) reasons.push('Geen bruikbare productfoto');
  if (p.price <= 0) reasons.push('Geen prijs');
  return reasons;
}
export function verifiedForCj(order: { status: string; payment_verified_at: string | null }) { return order.status === 'betaald' && !!order.payment_verified_at; }
export const cjAddressSchema = z.object({ countryCode: z.string().regex(/^[A-Z]{2}$/), country: z.string().min(2).max(80), province: z.string().min(1).max(80), city: z.string().min(1).max(80), zip: z.string().min(2).max(20), phone: z.string().min(5).max(30), street: z.string().min(3).max(200), houseNumber: z.string().min(1).max(20) });
/** Physical products below this selling price (shipping included) are skipped, never saved. */
export const CJ_MIN_PHYSICAL_PRICE_CENTS = 1500;
export const RULE_CHECK_NOTE = 'regelcontrole';
export const SOLD_OUT_NOTE = 'Uitverkocht bij leverancier';
function words(text: string) { return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4); }
/** True when the product text shares a word with the shop's niche keywords or menu categories. */
export function nicheFit(text: string, terms: string[]) { const t = new Set(words(text)); const all = terms.flatMap(words); return !all.length || all.some(w => t.has(w) || [...t].some(x => x.startsWith(w) || w.startsWith(x))); }
export function shortTitle(title: string, max = 70) { const t = title.replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; const cut = t.slice(0, max + 1); const i = cut.lastIndexOf(' '); return (i > 20 ? cut.slice(0, i) : t.slice(0, max)).trim(); }
/** Search phrases tried for a placeholder product, one per attempt. */
export function placeholderQuery(name: string, attempt: number) { const w = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean); const long = [...w].sort((a, b) => b.length - a.length); return [w.slice(0, 4).join(' '), w.slice(0, 2).join(' '), long[0] ?? ''][attempt] ?? ''; }
