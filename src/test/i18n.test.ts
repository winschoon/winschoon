import { describe, expect, it } from 'vitest';
import { DICTS, isRtl, LANGS } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import { NICHE_CHOICES, startAutopilotSchema } from '@/lib/autopilot';
import { deliveryLabel } from '@/lib/cj';

describe('Dari interface language', () => {
  it('offers Dari everywhere the shared language menu is used', () => {
    expect(LANGS.map(l => l.code)).toEqual(['nl', 'en', 'ps', 'fa']);
    expect(DICTS.fa.startFree).toBe('رایگان شروع کنید');
  });
  it('uses right-to-left layout for Dari and Pashto only', () => {
    expect(isRtl('fa')).toBe(true); expect(isRtl('ps')).toBe(true); expect(isRtl('en')).toBe(false); expect(isRtl('nl')).toBe(false);
  });
  it('does not show Pashto as a Dari fallback', () => {
    expect(localizedText('fa', 'Opslaan', 'Save', 'خوندي کول')).toBe('ذخیره');
  });
  it('translates delivery labels into Dari', () => {
    expect(deliveryLabel('CN', 'fa')).toBe('تحویل در ۷-۱۵ روز کاری');
    expect(deliveryLabel('NL', 'fa')).toBe('تحویل در ۳-۷ روز کاری');
  });
  it('provides Dari direction labels and accepts Dari onboarding', () => {
    expect(NICHE_CHOICES.every(choice => choice.length === 4 && choice[3].length > 0)).toBe(true);
    expect(startAutopilotSchema.parse({ requestId: crypto.randomUUID(), niches: ['Zorg- en praktijkspullen'], language: 'fa' }).language).toBe('fa');
  });
});
