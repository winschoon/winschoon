import { z } from 'zod';
export const CJ_DAILY_LIMIT = 5;
export const cjSettingsSchema = z.object({
  shopId: z.string().uuid(), enabled: z.boolean(), keywords: z.array(z.string().trim().min(1).max(80)).max(12), category_ids: z.array(z.string().trim().min(1).max(80)).max(12),
  margin_multiplier: z.number().min(1).max(20).default(2.5), usd_to_eur: z.number().min(0).max(5), min_rating: z.number().min(0).max(5), max_delivery_days: z.number().int().min(1).max(90), min_stock: z.number().int().min(1).max(10000), prefer_eu: z.boolean(), auto_publish: z.boolean(), destination_country: z.string().regex(/^[A-Z]{2}$/),
}).refine(s => !s.enabled || (s.usd_to_eur > 0 && (s.keywords.length > 0 || s.category_ids.length > 0)), 'Vul zoekwoorden/categorieën en de USD/EUR-koers in.');
export function cjPrice(costUsd: number, shippingUsd: number, fx: number, multiplier = 2.5) {
  if (![costUsd, shippingUsd, fx, multiplier].every(Number.isFinite) || costUsd <= 0 || shippingUsd < 0 || fx <= 0 || multiplier < 1) throw new Error('Invalid price inputs');
  const target = (costUsd + shippingUsd) * fx * multiplier;
  return Math.max(95, Math.ceil(target - 0.95 - 1e-9) * 100 + 95);
}
export function remainingCjQuota(count: number) { return Math.max(0, CJ_DAILY_LIMIT - count); }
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