import { z } from 'zod';
export const CJ_DAILY_LIMIT = 10;
export const cjSettingsSchema = z.object({
  shopId: z.string().uuid(), enabled: z.boolean(), keywords: z.array(z.string().trim().min(1).max(80)).max(12), category_ids: z.array(z.string().trim().min(1).max(80)).max(12),
  daily_target: z.number().int().min(10).max(20).default(10),
  margin_multiplier: z.number().min(1).max(20).default(2.5), usd_to_eur: z.number().min(0).max(5), min_rating: z.number().min(0).max(5), max_delivery_days: z.number().int().min(1).max(15), min_stock: z.number().int().min(1).max(10000), prefer_eu: z.boolean(), auto_publish: z.boolean(), destination_country: z.string().regex(/^[A-Z]{2}$/),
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
export function deliveryLabel(origin: string | null) { return origin && EU_COUNTRIES.has(origin) ? 'Levertijd 3-7 werkdagen' : 'Levertijd 7-15 werkdagen'; }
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
  if (p.days === null || p.days > settings.max_delivery_days) reasons.push('Levertijd ontbreekt of is langer dan 15 werkdagen');
  if (!p.image) reasons.push('Geen bruikbare productfoto');
  if (p.price <= 0) reasons.push('Geen prijs');
  return reasons;
}
export function verifiedForCj(order: { status: string; payment_verified_at: string | null }) { return order.status === 'betaald' && !!order.payment_verified_at; }
export const cjAddressSchema = z.object({ countryCode: z.string().regex(/^[A-Z]{2}$/), country: z.string().min(2).max(80), province: z.string().min(1).max(80), city: z.string().min(1).max(80), zip: z.string().min(2).max(20), phone: z.string().min(5).max(30), street: z.string().min(3).max(200), houseNumber: z.string().min(1).max(20) });