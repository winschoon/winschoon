import { describe, expect, it } from 'vitest';
import { cjPrice, CJ_MIN_PHYSICAL_PRICE_CENTS, cjSettingsSchema, nicheFit, placeholderQuery } from '@/lib/cj';
describe('CJ autopilot rules', () => {
  it('allows max delivery up to 25 but not 26', () => {
    const base = { shopId: crypto.randomUUID(), enabled: false, keywords: [], category_ids: [], daily_target: 10, margin_multiplier: 2.5, usd_to_eur: 0.9, min_rating: 0, min_stock: 5, prefer_eu: true, auto_publish: true, destination_country: 'NL' };
    expect(cjSettingsSchema.safeParse({ ...base, max_delivery_days: 25 }).success).toBe(true);
    expect(cjSettingsSchema.safeParse({ ...base, max_delivery_days: 26 }).success).toBe(false);
  });
  it('skips physical products under €15 including shipping', () => {
    expect(cjPrice(2, 1, 1) < CJ_MIN_PHYSICAL_PRICE_CENTS).toBe(true);
    expect(cjPrice(5, 3, 1) >= CJ_MIN_PHYSICAL_PRICE_CENTS).toBe(true);
  });
  it('checks niche fit against keywords or menu', () => {
    expect(nicheFit('Bamboo bathroom storage basket', ['storage', 'Badkamer'])).toBe(true);
    expect(nicheFit('Car seat cover', ['storage'])).toBe(false);
  });
  it('gives three different placeholder searches', () => {
    expect(placeholderQuery('Kunststof opbergmand met deksel groot', 0)).toBe('Kunststof opbergmand met deksel');
    expect(placeholderQuery('Kunststof opbergmand met deksel groot', 1)).toBe('Kunststof opbergmand');
    expect(placeholderQuery('Kunststof opbergmand met deksel groot', 2)).toBe('opbergmand');
  });
});
