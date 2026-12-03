import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { decodeProductPdf, isPrivateProductPdf, MAX_PRODUCT_PDF_BYTES, productPdfInput } from '@/lib/product-pdf';
import { validateProductPdf } from '@/lib/product-pdf.server';
import { libraryPdfSlug, libraryPdfProduct } from '@/lib/library';

const shop = '11111111-1111-4111-8111-111111111111';
const object = '22222222-2222-4222-8222-222222222222';
const encode = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');

describe('Private product PDFs', () => {
  it('accepts a real PDF without changing the uploaded bytes', async () => {
    const pdf = await PDFDocument.create(); pdf.addPage();
    const bytes = await pdf.save();
    expect(await validateProductPdf({ name: 'planner.pdf', base64: encode(bytes) })).toEqual(bytes);
  });
  it('rejects renamed non-PDFs and damaged PDF bodies', async () => {
    expect(() => decodeProductPdf({ name: 'planner.pdf', base64: btoa('<html>bad</html>') })).toThrow();
    await expect(validateProductPdf({ name: 'planner.pdf', base64: btoa('%PDF-invalid') })).rejects.toThrow();
  });
  it('rejects malformed, oversized, and wrongly named upload payloads', () => {
    expect(productPdfInput.safeParse({ name: 'planner.html', base64: btoa('%PDF-') }).success).toBe(false);
    expect(productPdfInput.safeParse({ name: 'planner.pdf', base64: 'not base64!' }).success).toBe(false);
    const bytes = new Uint8Array(MAX_PRODUCT_PDF_BYTES + 1); bytes.set(new TextEncoder().encode('%PDF-'));
    expect(() => decodeProductPdf({ name: 'planner.pdf', base64: encode(bytes) })).toThrow();
  });
  it('only accepts private PDF objects belonging to the current shop', () => {
    expect(isPrivateProductPdf(`${shop}/${object}.pdf`, shop)).toBe(true);
    expect(isPrivateProductPdf(`${object}/${shop}.pdf`, shop)).toBe(false);
    expect(isPrivateProductPdf(`${shop}/../${object}.pdf`, shop)).toBe(false);
    expect(isPrivateProductPdf(`https://example.com/${shop}/${object}.pdf`, shop)).toBe(false);
  });
  it('never substitutes a Dutch PDF for a missing Pashto or English PDF', () => {
    const products = [{ slug: libraryPdfSlug(object, 'nl'), is_digital: true }];
    expect(libraryPdfProduct(products, object, 'nl')).toBe(products[0]);
    expect(libraryPdfProduct(products, object, 'ps')).toBeUndefined();
    expect(libraryPdfProduct(products, object, 'en')).toBeUndefined();
  });
});
