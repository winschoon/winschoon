import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/jobs/daily-posts')({ server: { handlers: { POST: async ({ request }) => {
  const authFailure = await authenticateCronRequest(request); if (authFailure) return authFailure;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: apps } = await supabaseAdmin.from('shop_apps').select('shop_id,settings').eq('app_key', 'social').eq('enabled', true).limit(50);
  const { createDailyPost } = await import('@/lib/growth.server');
  let made = 0, failed = 0;
  for (const a of apps ?? []) { const s = a.settings && typeof a.settings === 'object' && !Array.isArray(a.settings) ? a.settings as Record<string, unknown> : {}; try { const r = await createDailyPost(a.shop_id, s['mode'] === 'auto'); if (!r.skipped) made++; } catch (e) { failed++; console.error('daily post failed', a.shop_id, e); } }
  return Response.json({ made, failed });
} } } });
