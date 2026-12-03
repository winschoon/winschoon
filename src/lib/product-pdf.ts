import { z } from 'zod';

export const MAX_PRODUCT_PDF_BYTES = 20 * 1024 * 1024;
export const productPdfInput = z.object({
  name: z.string().trim().min(1).max(200).regex(/\.pdf$/i),
  base64: z.string().min(1).max(4 * Math.ceil(MAX_PRODUCT_PDF_BYTES / 3))
    .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
});

export function isPrivateProductPdf(path: string, shopId: string) {
  return path.startsWith(`${shopId}/`) && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/.test(path);
}

export function decodeProductPdf(input: z.infer<typeof productPdfInput>) {
  const parsed = productPdfInput.parse(input);
  const bytes = Uint8Array.from(atob(parsed.base64), c => c.charCodeAt(0));
  if (!bytes.length || bytes.length > MAX_PRODUCT_PDF_BYTES) throw new Error('Kies een PDF van maximaal 20 MB.');
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw new Error('Dit bestand is geen PDF.');
  return bytes;
}
