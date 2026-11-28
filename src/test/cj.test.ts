import { describe, it, expect } from 'vitest';
import { cjPrice, remainingCjQuota, qualityReasons, forbiddenClaims, verifiedForCj } from '@/lib/cj';
describe('CJ business rules', () => {
  it('imports at most five per shop per day', () => { expect(remainingCjQuota(0)).toBe(5); expect(remainingCjQuota(4)).toBe(1); expect(remainingCjQuota(5)).toBe(0); expect(remainingCjQuota(6)).toBe(0); });
  it('defaults to x2.5 on cost plus shipping with an upward .95 ending', () => { expect(cjPrice(10,2,1)).toBe(3095); expect(cjPrice(10,2,1,3)).toBe(3695); expect(cjPrice(10,2,0.9)).toBe(2795); });
  const good = { title: 'Opbergmand', rating: 4.8, stock: 20, days: 5, material: 'Katoen', size: '30 cm', image: 'photo', googleCategory: '636', forbidden: false };
  const settings = { min_rating: 4, min_stock: 5, max_delivery_days: 14 };
  it('does not publish titles over 70 characters', () => { expect(qualityReasons({ ...good, title: 'a'.repeat(71) },settings)).toContain('Titel moet 1–70 tekens hebben'); expect(qualityReasons({ ...good, title: 'a'.repeat(70) },settings)).toEqual([]); });
  it('keeps unknown ratings in draft', () => expect(qualityReasons({ ...good, rating: null },settings)).toContain('Betrouwbare beoordeling ontbreekt of is te laag'));
  it('rejects trademark or forbidden claims instead of hiding brands', () => { expect(forbiddenClaims('Disney bag')).toBe(true); expect(qualityReasons({ ...good, forbidden: true },settings)).toContain('Verboden product of merkaanspraak'); });
  it('rejects stock below five', () => expect(qualityReasons({ ...good, stock: 4 },settings)).toContain('Onvoldoende voorraad'));
  it('rejects delivery beyond configured fourteen days', () => expect(qualityReasons({ ...good, days: 15 },settings)).toContain('Levertijd ontbreekt of is te lang'));
  it('requires a verified payment, not owner-entered paid status', () => { expect(verifiedForCj({ status: 'betaald', payment_verified_at: null })).toBe(false); expect(verifiedForCj({ status: 'betaald', payment_verified_at: '2026-11-28' })).toBe(true); expect(verifiedForCj({ status: 'geannuleerd', payment_verified_at: '2026-11-28' })).toBe(false); });
});