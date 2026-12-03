// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { productPdfInput, validPdfBase64, decodeProductPdf, MAX_PRODUCT_PDF_BYTES } from '@/lib/product-pdf';

describe('large PDF transport validation', () => {
  it('accepts 12 MB and 20 MB PDFs without recursive regexp stack overflow', () => {
    for (const size of [12345313, MAX_PRODUCT_PDF_BYTES]) {
      const bytes = Buffer.alloc(size, 65); bytes.write('%PDF-1.7');
      const base64 = bytes.toString('base64');
      expect(productPdfInput.safeParse({name:'book.pdf',base64}).success).toBe(true);
      expect(Buffer.from(decodeProductPdf({name:'book.pdf',base64})).equals(bytes)).toBe(true);
    }
  }, 20000);
  it('rejects invalid alphabet, internal/excess padding and incomplete groups', () => {
    for (const value of ['','AA=A','====','A===','AAA','AAA!','AA==AAAA','AAAA\nAAA']) expect(validPdfBase64(value)).toBe(false);
    for (const value of ['AAAA','AAA=','AA==']) expect(validPdfBase64(value)).toBe(true);
  });
});
