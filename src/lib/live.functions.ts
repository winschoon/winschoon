import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const liveMetrics = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc('live_shop_metrics');
  if (error) throw new Error('Owner access required');
  return data ?? [];
});
export const updateShopIdentity = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((d) => z.object({ shopId: z.string().uuid(), requested_domain: z.string().trim().max(200).refine((v) => !v || /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(v)), google_verification: z.string().trim().max(200), title_template: z.string().max(120) }).parse(d))
.handler(async ({ context, data }) => { const {shopId,...patch}=data; const { error }=await context.supabase.from('shops').update(patch).eq('id',shopId); if(error) throw new Error('Save failed'); return {ok:true}; });
