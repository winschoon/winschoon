import { describe, expect, it } from 'vitest';
import { ecbRateSchema, exchangeRateFallback, retryAfterSeconds } from '@/lib/cj-recovery';

describe('CJ ECB and recovery rules',()=>{
  it('reads the actual USD to EUR feed rate without inversion',()=>{
    expect(ecbRateSchema.parse({amount:1,base:'USD',date:'2026-11-27',rates:{EUR:0.91266}}).rates.EUR).toBe(0.91266);
    expect(ecbRateSchema.safeParse({amount:1,base:'EUR',date:'2026-11-27',rates:{EUR:0.91266}}).success).toBe(false);
  });
  it('uses the last known rate and never invents one',()=>{
    expect(exchangeRateFallback(0.91266)).toBe(0.91266);
    expect(()=>exchangeRateFallback(null)).toThrow();expect(()=>exchangeRateFallback(0)).toThrow();
  });
  it('honors provider retry seconds and dates',()=>{
    expect(retryAfterSeconds('60')).toBe(60);
    expect(retryAfterSeconds('Sat, 28 Nov 2026 12:01:00 GMT',Date.parse('2026-11-28T12:00:00Z'))).toBe(60);
  });
});