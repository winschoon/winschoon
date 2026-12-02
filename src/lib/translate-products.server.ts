import { streamResponse } from './gemini.server';
import { z } from 'zod';

const resultSchema = z.object({ translations: z.array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(200), description: z.string().max(5000) })).max(8) });
const languageNames = { en: 'English', ps: 'Pashto', fa: 'Dari (Afghan Persian, دری)' } as const;
export type TranslationLanguage = keyof typeof languageNames;
export type SourceProduct = { id: string; name: string; description: string | null };

async function sourceHash(product: SourceProduct) {
  const bytes = new TextEncoder().encode(`${product.name}\n${product.description ?? ''}`);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

export async function translationHash(product: SourceProduct) { return sourceHash(product); }

export async function generateProductTranslations(products: SourceProduct[], language: TranslationLanguage) {
  const schema = {
    type: 'object', additionalProperties: false, required: ['translations'],
    properties: { translations: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'name', 'description'], properties: { id: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' } } } } },
  } as const;
  const stream = await streamResponse({
    model: 'google/gemini-3.1-flash-lite',
    instructions: `Translate product titles and descriptions into ${languageNames[language]}. Preserve every fact, measurement, price reference and delivery promise exactly. Do not add claims, brands, emoji or marketing copy. Keep line breaks in descriptions. Return every supplied product id.`,
    input: [{ role: 'user', content: JSON.stringify(products.map(p => ({ id: p.id, name: p.name, description: p.description ?? '' }))) }],
    text: { format: { type: 'json_schema', name: 'product_translations', schema, strict: true } },
  });
  let text = '';
  for await (const event of stream) {
    if (event.type === 'response.output_text.delta') text += event.delta;
  }
  const parsed = resultSchema.parse(JSON.parse(text));
  const allowed = new Set(products.map(p => p.id));
  return Promise.all(parsed.translations.filter(t => allowed.has(t.id)).map(async t => {
    const source = products.find(p => p.id === t.id)!;
    return { product_id: t.id, language, source_hash: await sourceHash(source), name: t.name, description: t.description, updated_at: new Date().toISOString() };
  }));
}
