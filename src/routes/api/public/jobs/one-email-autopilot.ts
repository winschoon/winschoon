import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/jobs/one-email-autopilot')({ server: { handlers: { POST: async ({ request }) => {
  const denied = await authenticateCronRequest(request); if (denied) return denied;
  const input = z.discriminatedUnion('kind', [z.object({ kind: z.literal('queue') }), z.object({ kind: z.literal('doctor'), shard: z.number().int().min(0).max(9) })]).safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Invalid request' }, { status: 400 });
  const work = (async () => {
    const { runAutopilotQueue, runAutopilotDoctor } = await import('@/lib/autopilot.server');
    return input.data.kind === 'queue' ? runAutopilotQueue({ scheduled: true }) : runAutopilotDoctor(input.data.shard);
  })();
  if ('waitUntil' in request && typeof request.waitUntil === 'function') { request.waitUntil(work); return Response.json({ accepted: true }, { status: 202 }); }
  return Response.json(await work);
} } } });