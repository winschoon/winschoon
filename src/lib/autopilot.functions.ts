import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { shopAccess } from './shop-access';
import { isPlatformOwner } from './quality';
import { autopilotSettingsSchema, canStartPersonalShop, FX_WAIT, startAutopilotSchema } from './autopilot';

export const getMyAutopilot = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [{ data: { user } }, jobs, settings] = await Promise.all([
    context.supabase.auth.getUser(),
    context.supabase.from('shop_autopilot_jobs').select('id,shop_id,kind,status,niches,reason,created_at,finished_at').eq('user_id', context.userId).order('created_at', { ascending: false }).limit(30),
    context.supabase.from('shop_autopilot_settings').select('*,shop:shops!inner(id,name,slug,requested_domain,verified_domain)').eq('shop.owner_id', context.userId),
  ]);
  if (jobs.error || settings.error) throw new Error('Automatisering kon niet laden.');
  return { jobs: jobs.data ?? [], settings: settings.data ?? [], emailConfirmed: !!user?.email_confirmed_at, email: user?.email ?? '', payoutsAvailable: false as const };
});

export const startOneEmailShop = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => startAutopilotSchema.parse(d)).handler(async ({ context, data }) => {
    const { data: { user } } = await context.supabase.auth.getUser();
    if (!user?.email || !user.email_confirmed_at) throw new Error('Bevestig eerst je e-mailadres.');
    const { count } = await context.supabase.from('shops').select('id', { count: 'exact', head: true }).eq('owner_id', context.userId);
    if (!canStartPersonalShop(user.email.toLowerCase() === 'shop@winschoon.com', count ?? 0)) throw new Error('Je hebt het maximum van 25 winkels bereikt. Verwijder eerst een winkel of neem contact op.');
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    const { data: existing } = await sb.from('shop_autopilot_jobs').select('id,user_id,shop_id,status').eq('id', data.requestId).maybeSingle();
    if (existing && existing.user_id !== context.userId) throw new Error('Aanvraag niet beschikbaar.');
    if (existing) return { id: existing.id, status: existing.status };
    const queued = await sb.rpc('enqueue_owner_autopilot', { _id: data.requestId, _user: context.userId, _email: user.email, _niches: data.niches, _language: data.language });
    if (queued.error || !queued.data) throw new Error('Aanvraag opslaan mislukt.');
    const requestId = queued.data;
    const { runAutopilotQueue } = await import('./autopilot.server');
    const request = getRequest();
    if ('waitUntil' in request && typeof request.waitUntil === 'function') request.waitUntil(runAutopilotQueue({ jobId: requestId, limit: 1, scheduled: false }));
    else await runAutopilotQueue({ jobId: requestId, limit: 1, scheduled: false });
    const { data: current } = await sb.from('shop_autopilot_jobs').select('status,reason').eq('id', requestId).single();
    if (current?.status === 'paused' || current?.status === 'error') throw new Error(current.reason || 'De winkel kon niet worden aangemaakt. Probeer het opnieuw.');
    return { id: requestId, status: current?.status ?? 'queued' };
  });

export const saveAutopilotSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => autopilotSettingsSchema.parse(d)).handler(async ({ context, data }) => {
    await shopAccess(context.supabase, data.shopId, 'owner');
    const { data: settings } = await context.supabase.from('shop_autopilot_settings').select('revision').eq('shop_id', data.shopId).single();
    if (!settings) throw new Error('Automatisering niet gevonden.');
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    const revision = settings.revision + 1;
    const { error } = await sb.from('shop_autopilot_settings').update({ niches: data.niches, digital_per_week: data.digital_per_week, digital_price_cents: data.digital_price_cents, enabled: data.enabled, doctor_enabled: data.doctor_enabled, social_enabled: data.social_enabled, revision }).eq('shop_id', data.shopId);
    if (error) throw new Error('Instellingen opslaan mislukt.');
    await sb.from('shop_autopilot_jobs').update({ status: 'cancelled', reason: 'Richtingen of planning gewijzigd.' }).eq('shop_id', data.shopId).in('status', ['queued', 'assembling']);
    await sb.from('shops').update({ niche: data.niches.join(' · ') }).eq('id', data.shopId);
    await sb.from('cj_settings').update({ keywords: data.niches }).eq('shop_id', data.shopId);
    await sb.from('shop_apps').upsert({ shop_id: data.shopId, app_key: 'social', enabled: data.enabled && data.social_enabled, settings: { mode: 'auto' } }, { onConflict: 'shop_id,app_key' });
    return { ok: true };
  });

// This is a continuation of an explicit onboarding request, not a page-load AI worker.
export const continueOneEmailSetup = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ requestId: z.string().uuid() }).parse(d)).handler(async ({ context, data }) => {
    const { data: job } = await context.supabase.from('shop_autopilot_jobs').select('id,user_id,shop_id,kind,status,content').eq('id', data.requestId).single();
    if (!job || job.user_id !== context.userId || job.kind !== 'onboarding') throw new Error('Aanvraag niet beschikbaar.');
    if (job.shop_id) await shopAccess(context.supabase, job.shop_id, 'owner');
    if (job.status !== 'completed' && !job.content) return { waiting: true };
    const { continueOwnerSetup } = await import('./autopilot.server');
    const work = continueOwnerSetup(job.id, context.userId);
    const request = getRequest();
    if ('waitUntil' in request && typeof request.waitUntil === 'function') { request.waitUntil(work); return { accepted: true }; }
    return work;
  });

export const getAutopilotAdmin = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [{ data: admin }, { data: { user } }] = await Promise.all([context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' }), context.supabase.auth.getUser()]);
  if (!isPlatformOwner(user?.email, admin === true, !!user?.email_confirmed_at)) throw new Error('Geen toegang.');
  const [runtime, jobs] = await Promise.all([context.supabase.from('shop_autopilot_runtime').select('paused_reason,resume_after,usd_to_eur').eq('key', 'queue').single(), context.supabase.from('shop_autopilot_jobs').select('id,shop_id,kind,status,niches,reason,created_at').order('created_at', { ascending: false }).limit(60)]);
  if (runtime.error || jobs.error) throw new Error('Wachtrij kon niet laden.');
  return { runtime: runtime.data, jobs: jobs.data ?? [] };
});
export const setAutopilotCurrency = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => z.object({ usd_to_eur: z.number().positive().max(5) }).parse(d)).handler(async ({ context, data }) => {
    const [{ data: admin }, { data: { user } }] = await Promise.all([context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' }), context.supabase.auth.getUser()]);
    if (!isPlatformOwner(user?.email, admin === true, !!user?.email_confirmed_at)) throw new Error('Geen toegang.');
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    const saved = await sb.from('shop_autopilot_runtime').update({ usd_to_eur: data.usd_to_eur }).eq('key', 'queue');
    if (saved.error) throw new Error('Koers opslaan mislukt.');
    const { data: settings } = await sb.from('shop_autopilot_settings').select('shop_id').eq('enabled', true).limit(1000);
    const ids = settings?.map(s => s.shop_id) ?? [];
    if (ids.length) {
      const changed = await sb.from('cj_settings').update({ usd_to_eur: data.usd_to_eur, enabled: true, paused_reason: null }).in('shop_id', ids).eq('paused_reason', FX_WAIT);
      if (changed.error) throw new Error('Koers opgeslagen; importinstellingen konden niet worden bijgewerkt.');
    }
    return { ok: true };
  });