import { z } from 'zod';

export const ecbRateSchema = z.object({ base: z.literal('USD'), amount: z.literal(1), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), rates: z.object({ EUR: z.number().positive().finite() }) });
export function retryAfterSeconds(value: string | null, now = Date.now()) {
  if (!value) return 0;
  const seconds = Number(value);
  return Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : Math.max(0, Math.ceil((Date.parse(value) - now) / 1000) || 0);
}
export function exchangeRateFallback(rate: number | null) {
  if (rate === null || !Number.isFinite(rate) || rate <= 0) throw new Error('Geen geverifieerde ECB-koers beschikbaar; CJ-import wacht.');
  return rate;
}