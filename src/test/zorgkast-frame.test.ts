import { describe, expect, it } from 'vitest';
import { isZorgkastFrame } from '@/lib/zorgkast-frame';

describe('physical photo frame in Zorgkast', () => {
  const frame = { handle: 'digitale-fotolijst-van-acryl-5-inch-speelt-je-fotos-en-videos-af-met-ingebouwde-accu-gratis-verzending' };
  it('only corrects the actual frame in Zorgkast', () => {
    expect(isZorgkastFrame('zorgkast', frame)).toBe(true);
    expect(isZorgkastFrame('andere-winkel', frame)).toBe(false);
    expect(isZorgkastFrame('zorgkast', { handle: 'digitale-detox-2027' })).toBe(false);
  });
});
