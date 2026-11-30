import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { publicClient } from './public.server';

export const getProductTranslations = createServerFn({ method: 'POST' })
  .inputValidator(d => z.object({ productIds: z.array(z.string().uuid()).min(1).max(8), language: z.enum(['en', 'ps', 'fa']) }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const ids = [...new Set(data.productIds)];
    const [{ data: products }, { data: cached }] = await Promise.all([
      sb.from('products').select('id,name,description').in('id', ids).eq('active', true),
      sb.from('product_translations').select('product_id,source_hash,name,description').in('product_id', ids).eq('language', data.language),
    ]);
    if (!products?.length) return { translations: {} as Record<string, { name: string; description: string }> };
    const { translationHash } = await import('./translate-products.server');
    const hashes = new Map(await Promise.all(products.map(async p => [p.id, await translationHash(p)] as const)));
    const translations: Record<string, { name: string; description: string }> = {};
    for (const row of cached ?? []) {
      if (row.source_hash === hashes.get(row.product_id)) translations[row.product_id] = { name: row.name, description: row.description };
    }
    const missing = products.filter(p => !translations[p.id]);
    if (missing.length) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: allowed } = await supabaseAdmin.rpc('claim_translation_quota', { _count: missing.length });
      if (allowed) {
        try {
          const { generateProductTranslations } = await import('./translate-products.server');
          const generated = await generateProductTranslations(missing, data.language);
          if (generated.length) {
            const saved = await supabaseAdmin.from('product_translations').upsert(generated, { onConflict: 'product_id,language' });
            if (saved.error) throw saved.error;
            for (const row of generated) translations[row.product_id] = { name: row.name, description: row.description };
          }
        } catch (error) {
          console.error('Product translation unavailable', error instanceof Error ? error.name : 'UnknownError');
        }
      }
    }
    return { translations };
  });
