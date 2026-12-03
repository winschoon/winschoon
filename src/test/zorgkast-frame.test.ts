import { describe, expect, it } from 'vitest';
import { frameCopy, isZorgkastFrame } from '@/lib/zorgkast-frame';

describe('physical photo frame in Zorgkast', () => {
  const frame = { handle: 'digitale-fotolijst-van-acryl-5-inch-speelt-je-fotos-en-videos-af-met-ingebouwde-accu-gratis-verzending' };
  it('only corrects the actual frame in Zorgkast', () => {
    expect(isZorgkastFrame('zorgkast', frame)).toBe(true);
    expect(isZorgkastFrame('andere-winkel', frame)).toBe(false);
    expect(isZorgkastFrame('zorgkast', { handle: 'digitale-detox-2027' })).toBe(false);
  });
  it('provides honest physical-product copy in all four languages', () => {
    expect(Object.keys(frameCopy).sort()).toEqual(['en', 'fa', 'nl', 'ps']);
    for (const copy of Object.values(frameCopy)) {
      expect(copy.description).toContain('USB-C');
      expect(copy.source).toContain('Winschoon');
      expect(copy.buy).toContain('Winschoon');
      expect(copy.description).not.toContain('PDF');
    }
  });
});
