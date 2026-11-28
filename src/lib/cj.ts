import { z } from 'zod';
export const CJ_DAILY_LIMIT = 10;
export const cjSettingsSchema = z.object({
  shopId: z.string().uuid(), enabled: z.boolean(), keywords: z.array(z.string().trim().min(1).max(80)).max(12), category_ids: z.array(z.string().trim().min(1).max(80)).max(12),
  daily_target: z.number().int().min(10).max(20).default(10),
  margin_multiplier: z.number().min(1).max(20).default(2.5), usd_to_eur: z.number().min(0).max(5), min_rating: z.number().min(0).max(5), max_delivery_days: z.number().int().min(1).max(90), min_stock: z.number().int().min(1).max(10000), prefer_eu: z.boolean(), auto_publish: z.boolean(), destination_country: z.string().regex(/^[A-Z]{2}$/),
}).refine(s => !s.enabled || (s.usd_to_eur > 0 && (s.keywords.length > 0 || s.category_ids.length > 0)), 'Vul zoekwoorden/categorieën en de USD/EUR-koers in.');
export function cjPrice(costUsd: number, shippingUsd: number, fx: number, multiplier = 2.5) {
  if (![costUsd, shippingUsd, fx, multiplier].every(Number.isFinite) || costUsd <= 0 || shippingUsd < 0 || fx <= 0 || multiplier < 1) throw new Error('Invalid price inputs');
  const target = (costUsd + shippingUsd) * fx * multiplier;
  return Math.max(95, Math.ceil(target - 0.95 - 1e-9) * 100 + 95);
}
export function remainingCjQuota(count: number, target = CJ_DAILY_LIMIT) { return Math.max(0, Math.min(20, Math.max(10, target)) - count); }
export function physicalPublishable(p: {is_digital:boolean;cj_product_id:string|null;cj_variant_id:string|null;cj_verified_at:string|null;quality_checked_at:string|null;quality_reason:string|null}) { return p.is_digital || !!(p.cj_product_id && p.cj_variant_id && p.cj_verified_at && p.quality_checked_at && !p.quality_reason); }
export function exactCjLines(items:Array<{product_id:string;qty:number}>,products:Array<{id:string;is_digital:boolean;cj_product_id:string|null;cj_variant_id:string|null}>) {
  return items.flatMap(i=>{const p=products.find(p=>p.id===i.product_id);if(!p)throw new Error('Missing ordered product');if(p.is_digital)return [];if(!p.cj_product_id||!p.cj_variant_id)throw new Error('Missing exact CJ mapping');return [{vid:p.cj_variant_id,quantity:i.qty,storeLineItemId:p.id}];});
}
export function amsterdamDay(date = new Date()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(date); }
export const EU_COUNTRIES = new Set(['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE']);
export function forbiddenClaims(text: string) { return /\b(nike|adidas|disney|pokemon|pokémon|lego|gucci|rolex|apple|samsung|replica|counterfeit|cures?|cancer|weapon|firearm|pesticide|tobacco|vape)\b/i.test(text); }
export function qualityReasons(p: { title: string; rating: number | null; stock: number; days: number | null; material: string; size: string; image: string; googleCategory: string; forbidden: boolean }, settings: { min_rating: number; min_stock: number; max_delivery_days: number }) {
  const reasons: string[] = [];
  if (!p.title || p.title.length > 70) reasons.push('Titel moet 1–70 tekens hebben');
  if (p.forbidden || forbiddenClaims(p.title)) reasons.push('Verboden product of merkaanspraak');
  if (p.rating === null || p.rating < settings.min_rating) reasons.push('Betrouwbare beoordeling ontbreekt of is te laag');
  if (p.stock < settings.min_stock) reasons.push('Onvoldoende voorraad');
  if (p.days === null || p.days > settings.max_delivery_days) reasons.push('Levertijd ontbreekt of is te lang');
  if (!p.material || !p.size) reasons.push('Materiaal of afmetingen ontbreken');
  if (!p.image) reasons.push('Geen bruikbare productfoto');
  if (!/^\d+$/.test(p.googleCategory)) reasons.push('Google-productcategorie ontbreekt');
  return reasons;
}
export function verifiedForCj(order: { status: string; payment_verified_at: string | null }) { return order.status === 'betaald' && !!order.payment_verified_at; }
export const cjAddressSchema = z.object({ countryCode: z.string().regex(/^[A-Z]{2}$/), country: z.string().min(2).max(80), province: z.string().min(1).max(80), city: z.string().min(1).max(80), zip: z.string().min(2).max(20), phone: z.string().min(5).max(30), street: z.string().min(3).max(200), houseNumber: z.string().min(1).max(20) });