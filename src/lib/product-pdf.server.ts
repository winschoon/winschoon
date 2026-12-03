import { PDFDocument } from 'pdf-lib';
import { decodeProductPdf, type productPdfInput } from './product-pdf';
import type { z } from 'zod';

export async function validateProductPdf(input: z.infer<typeof productPdfInput>) {
  const bytes = decodeProductPdf(input);
  try {
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
    if (!pdf.getPageCount()) throw new Error('empty');
  } catch {
    throw new Error('De PDF is beschadigd, leeg of beveiligd met een wachtwoord.');
  }
  return bytes;
}
