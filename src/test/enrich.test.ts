import { describe, it, expect } from 'vitest';
import { cleanTitle, shopPrice, templateTexts, composeDescription, cjPidFromUrl } from '@/lib/enrich';
import { roleAllows } from '@/lib/shop-access';
describe('product autopilot', () => {
  it('title max 100, no brands or emoji', () => { const t = cleanTitle('🔥 Nike sporttas waterdicht ' + 'groot '.repeat(30)); expect(t.length).toBeLessThanOrEqual(100); expect(t).not.toMatch(/nike|🔥/i); });
  it('physical price at least €15 and ends on .95', () => { expect(shopPrice(900, true)).toBe(1595); expect(shopPrice(2210, true)).toBe(2295); expect(shopPrice(500, false)).toBe(595); });
  it('template short text max 300 and mentions supplier delivery time', () => { const t = templateTexts({ title: 'Mand', supplierText: 'x '.repeat(400), days: 12, physical: true }); expect(t.short.length).toBeLessThanOrEqual(300); expect(composeDescription(t)).toContain('12 werkdagen'); });
  it('reads CJ product ids only from CJ links', () => { expect(cjPidFromUrl('https://cjdropshipping.com/product/basket-p-1234ABCD-5678.html')).toBe('1234ABCD-5678'); expect(cjPidFromUrl('https://evil.com/x-p-1234ABCD.html')).toBeNull(); });
  it('Beheerder can edit but not manage owner settings', () => { expect(roleAllows('manager', 'edit')).toBe(true); expect(roleAllows('manager', 'owner')).toBe(false); });
});
