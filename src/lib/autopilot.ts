import { z } from 'zod';
export const DEFAULT_DIGITAL_PER_WEEK = 3;
export const AUTOPILOT_BATCH_LIMIT = 10;
export const FX_WAIT = 'Wacht op de platformkoers USD/EUR';
export const nichesSchema = z.array(z.string().trim().min(2).max(80)).min(1).max(3)
  .refine(values => new Set(values.map(value => value.toLowerCase())).size === values.length, 'Kies verschillende richtingen.');
export const startAutopilotSchema = z.object({ requestId: z.string().uuid(), niches: nichesSchema, language: z.enum(['nl', 'en', 'ps', 'fa']) });
export const autopilotSettingsSchema = z.object({ shopId: z.string().uuid(), niches: nichesSchema, digital_per_week: z.number().int().min(0).max(20), digital_price_cents: z.number().int().min(1).max(1000000), enabled: z.boolean(), doctor_enabled: z.boolean(), social_enabled: z.boolean() });
export const NICHE_CHOICES = [
  ['Leesaccessoires', 'Reading accessories', 'لوستلو لوازم', 'لوازم مطالعه'], ['Koffie en thee', 'Coffee and tea', 'قهوه او چای', 'قهوه و چای'],
  ['Bad en verzorging', 'Bath and self-care', 'حمام او پاملرنه', 'حمام و مراقبت شخصی'], ['Kunstplanten en tuin', 'Artificial plants and garden', 'مصنوعي بوټي او باغ', 'گیاهان مصنوعی و باغ'],
  ['Opbergen en organiseren', 'Storage and organisation', 'ساتنه او تنظیم', 'نگهداری و نظم'], ['Fietsaccessoires', 'Cycling accessories', 'د بایسکل لوازم', 'لوازم بایسکل'],
  ['Creatieve hobby’s', 'Creative hobbies', 'تخلیقي شوقونه', 'سرگرمی‌های خلاقانه'], ['Sportaccessoires', 'Sports accessories', 'د ورزش لوازم', 'لوازم ورزشی'],
  ['Huisdieren', 'Pet accessories', 'د کورنیو حیواناتو لوازم', 'لوازم حیوانات خانگی'], ['Planners en kantoor', 'Planners and office', 'پلانونه او دفتر', 'پلانرها و لوازم دفتر'],
  ['Keukenaccessoires', 'Kitchen accessories', 'د پخلنځي لوازم', 'لوازم آشپزخانه'], ['Reisaccessoires', 'Travel accessories', 'د سفر لوازم', 'لوازم سفر'],
] as const;
export function autopilotWeek(date = new Date()) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(date);
  const monday = new Date(`${day}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}
export function remainingDigitalSlots(target: number, alreadyQueued: number) {
  return Math.max(0, Math.min(20, target) - Math.max(0, alreadyQueued));
}
export function canStartPersonalShop(platformOwner: boolean, ownedShops: number) { return !platformOwner || ownedShops < 25; }
export function doctorShard(id: string) { return parseInt(id.replaceAll('-', '').slice(0, 8), 16) % 10; }
export function amsterdamMorning(day: string) {
  const probe = new Date(`${day}T10:00:00Z`);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' }).format(probe));
  return new Date(probe.getTime() - (hour - 10) * 3600000).toISOString();
}