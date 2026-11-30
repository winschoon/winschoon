import { describe, it, expect } from 'vitest';
import { AUTOPILOT_BATCH_LIMIT, DEFAULT_DIGITAL_PER_WEEK, nichesSchema, autopilotWeek, remainingDigitalSlots, canStartPersonalShop, doctorShard, amsterdamMorning, startAutopilotSchema } from '@/lib/autopilot';
import { cleanGeneratedLogoSvg, safeLogoSvg } from '@/lib/logo';
describe('One-email autopilot rules', () => {
  it('defaults the weekly digital plan to three', () => expect(DEFAULT_DIGITAL_PER_WEEK).toBe(3));
  it('bounds scheduled work to ten queue jobs per run', () => expect(AUTOPILOT_BATCH_LIMIT).toBe(10));
  it('requires at least one niche', () => expect(nichesSchema.safeParse([]).success).toBe(false));
  it('accepts exactly three distinct niches', () => expect(nichesSchema.parse(['Lezen', 'Planners', 'Koffie'])).toHaveLength(3));
  it('refuses more than three niches', () => expect(nichesSchema.safeParse(['Lezen', 'Planners', 'Koffie', 'Tuin']).success).toBe(false));
  it('does not count duplicate directions as separate niches', () => expect(nichesSchema.safeParse(['Lezen', ' lezen ']).success).toBe(false));
  it('uses Amsterdam weeks for the weekly plan', () => expect(autopilotWeek(new Date('2026-11-29T23:30:00Z'))).toBe('2026-11-30'));
  it('keeps prepared morning posts on Amsterdam time across daylight saving', () => { expect(amsterdamMorning('2026-11-28')).toBe('2026-11-28T09:00:00.000Z'); expect(amsterdamMorning('2026-07-28')).toBe('2026-07-28T08:00:00.000Z'); });
  it('does not add weekly digital slots after the quota is already queued', () => { expect(remainingDigitalSlots(3, 3)).toBe(0); expect(remainingDigitalSlots(3, 2)).toBe(1); });
  it('allows the platform owner up to 25 individual shops without changing ten-shop batches', () => { expect(canStartPersonalShop(true, 24)).toBe(true); expect(canStartPersonalShop(true, 25)).toBe(false); expect(canStartPersonalShop(false, 25)).toBe(true); expect(AUTOPILOT_BATCH_LIMIT).toBe(10); });
  it('accepts Dari as a right-to-left shop language', () => { expect(startAutopilotSchema.parse({ requestId: crypto.randomUUID(), niches: ['Zorg'], language: 'fa' }).language).toBe('fa'); });
  it('distributes shop doctor checks across ten stable shards', () => { expect(doctorShard('00000009-0000-0000-0000-000000000000')).toBe(9); expect(doctorShard('0000000a-0000-0000-0000-000000000000')).toBe(0); });
  it('normalizes benign generated spacing without accepting active SVG content', () => {
    const svg = '<svg viewBox="0 0 512 512"><text x="20" y="30" letter-spacing="1">Leeshoek</text></svg>';
    expect(() => safeLogoSvg(svg)).toThrow(); expect(cleanGeneratedLogoSvg(svg)).not.toContain('letter-spacing');
    expect(() => cleanGeneratedLogoSvg('<svg viewBox="0 0 512 512"><script>alert(1)</script></svg>')).toThrow();
  });
});