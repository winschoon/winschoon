import { z } from 'zod';

export const MAX_PRODUCT_PDF_BYTES = 20 * 1024 * 1024;
// Avoid a repeated-group regexp: a valid multi-megabyte PDF can exhaust the JS stack.
export function validPdfBase64(value: string) {
  if (!value.length || value.length % 4 !== 0) return false;
  const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0;
  for (let i = 0; i < value.length - padding; i++) {
    const c = value.charCodeAt(i);
    if (!(c >= 65 && c <= 90 || c >= 97 && c <= 122 || c >= 48 && c <= 57 || c === 43 || c === 47)) return false;
  }
  return true;
}
export const productPdfInput = z.object({
  name: z.string().trim().min(1).max(200).regex(/\.pdf$/i),
  base64: z.string().min(1).max(4 * Math.ceil(MAX_PRODUCT_PDF_BYTES / 3))
    .refine(validPdfBase64, 'Ongeldige PDF-bestandsinhoud'),
});

export function isPrivateProductPdf(path: string, shopId: string) {
  return path.startsWith(`${shopId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/.test(path);
}

/** A stored product PDF in another shop's folder (e.g. shared library copies). Callers must check that the folder's shop has the same owner. */
export function sharedProductPdfFolder(path: string): string | null {
  const m = /^([0-9a-f-]{36})\/[0-9a-f-]{36}\.pdf$/.exec(path);
  return m ? m[1] ?? null : null;
}

export function decodeProductPdf(input: z.infer<typeof productPdfInput>) {
  const parsed = productPdfInput.parse(input);
  const padding = parsed.base64.endsWith('==') ? 2 : parsed.base64.endsWith('=') ? 1 : 0;
  if (parsed.base64.length / 4 * 3 - padding > MAX_PRODUCT_PDF_BYTES) throw new Error('Kies een PDF van maximaal 20 MB.');
  const bytes = Uint8Array.from(atob(parsed.base64), c => c.charCodeAt(0));
  if (!bytes.length || bytes.length > MAX_PRODUCT_PDF_BYTES) throw new Error('Kies een PDF van maximaal 20 MB.');
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw new Error('Dit bestand is geen PDF.');
  return bytes;
}
