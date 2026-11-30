import { GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { AUTOPILOT_BATCH_LIMIT, DEFAULT_DIGITAL_PER_WEEK, autopilotWeek, doctorShard, amsterdamMorning } from './autopilot';
import { preparedIdentity } from './scaling';
import { svgDataUri, slugify } from './format';
import { amsterdamDay } from './cj';
import { LEGAL_TEMPLATES, SETUP_PAGES } from './legal-templates';
import { renderAutopilotLogo, renderDigitalCover } from './autopilot-logo.server';
import type { Database } from '@/integrations/supabase/types';
type Job = Database['public']['Tables']['shop_autopilot_jobs']['Row'];
const digitalContent = z.object({ title: z.string().min(1).max(200), description: z.string().max(2000), content: z.string().min(20).max(100000), format: z.enum(['pdf', 'app']) });
const socialContent = z.object({ productId: z.string().uuid(), caption: z.string().max(2000), hashtags: z.string().max(1000) });

async function populateRecurringJobs() {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: runtime } = await sb.from('shop_autopilot_runtime').select('scan_cursor,paused_reason,resume_after').eq('key', 'queue').single();
  if (!runtime || (runtime.paused_reason && (!runtime.resume_after || Date.parse(runtime.resume_after) > Date.now()))) return;
  const cursor = runtime.scan_cursor;
  const { data: settings, error } = await sb.from('shop_autopilot_settings').select('*,shop:shops!inner(id,owner_id,language,contact_email)').eq('enabled', true).order('shop_id').range(cursor, cursor + 99);
  if (error) throw new Error('Planning laden mislukt');
  const week = autopilotWeek(), day = amsterdamDay();
  let inserted = 0;
  for (const a of settings ?? []) {
    const shop = a.shop;
    if (!shop.owner_id || !shop.contact_email) continue;
    const { data: current } = await sb.from('shop_autopilot_jobs').select('id,slot,status').eq('shop_id', shop.id).eq('kind', 'digital').eq('period', week);
    for (let slot = 1; slot <= a.digital_per_week && inserted < 100; slot++) {
      const prior = current?.find(j => j.slot === slot);
      if (prior && prior.status !== 'cancelled') continue;
      const row = { user_id: shop.owner_id, shop_id: shop.id, kind: 'digital', niches: a.niches, language: shop.language, contact_email: shop.contact_email, period: week, slot, revision: a.revision, status: 'queued', content: null };
      const saved = prior ? await sb.from('shop_autopilot_jobs').update(row).eq('id', prior.id).eq('status', 'cancelled') : await sb.from('shop_autopilot_jobs').insert(row);
      if (saved.error && saved.error.code !== '23505') throw saved.error;
      inserted++;
    }
    if (a.social_enabled) {
      const saved = await sb.from('shop_autopilot_jobs').insert({ user_id: shop.owner_id, shop_id: shop.id, kind: 'social', niches: a.niches, language: shop.language, contact_email: shop.contact_email, period: day, revision: a.revision });
      if (saved.error && saved.error.code !== '23505') throw saved.error;
    }
  }
  await sb.from('shop_autopilot_runtime').update({ scan_cursor: (settings?.length ?? 0) < 100 ? 0 : cursor + 100 }).eq('key', 'queue');
}

async function processJob(job: Job) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: { user } } = await sb.auth.admin.getUserById(job.user_id);
  if (!user?.email_confirmed_at || !user.email) {
    await sb.from('shop_autopilot_jobs').update({ status: 'cancelled', reason: 'Eigenaar ontbreekt of e-mail is niet bevestigd.' }).eq('id', job.id);
    if (!user && job.shop_id) await sb.from('shop_autopilot_settings').update({ enabled: false }).eq('shop_id', job.shop_id);
    return;
  }
  if (job.kind === 'onboarding') {
    if (!job.content) {
      const { prepareBatchIdentity } = await import('./scaling.server');
      const { data: names } = await sb.from('shops').select('name').order('id').limit(5000);
      const identity = await prepareBatchIdentity({ niche: job.niches.join(' · '), language: job.language, existingNames: names?.map(s => s.name) ?? [], suffix: job.planned_id.slice(0, 8) });
      const naturalSlug = slugify(identity.name).slice(0, 60);
      const reserved = ['admin', 'api', 'auth', 'dashboard', 'media', 'nieuw', 'start', 'markt', 'hulp', 's', 'k', 'www'];
      const { data: taken } = await sb.from('shops').select('id').or(`slug.eq.${naturalSlug},requested_domain.eq.${naturalSlug}.winschoon.com,verified_domain.eq.${naturalSlug}.winschoon.com`).limit(1);
      if (naturalSlug.length >= 2 && !reserved.includes(naturalSlug) && !taken?.length) identity.slug = naturalSlug;
      const themes = ['modern', 'warm', 'minimal', 'bold'];
      const content = { ...identity, menu: [...new Set([...job.niches.map(n => n.slice(0, 40)), ...identity.menu])].slice(0, 12), theme: themes[parseInt(job.planned_id.slice(0, 2), 16) % themes.length] ?? 'modern', pages: [
        { slug: 'over-ons', title: 'Over ons', body: identity.about },
        ...LEGAL_TEMPLATES.map(p => ({ slug: p.slug, title: p.title, body: p.body(identity.name, user.email ?? job.contact_email) })),
        ...SETUP_PAGES.map(p => ({ slug: p.slug, title: p.title, body: p.body(identity.name, user.email ?? job.contact_email) })),
      ] };
      const saved = await sb.from('shop_autopilot_jobs').update({ content, status: 'assembling' }).eq('id', job.id).eq('status', 'generating');
      if (saved.error) throw new Error('OUTPUT_SAVE_FAILED');
      job.content = content;
    }
    const content = preparedIdentity.extend({ theme: z.enum(['modern', 'warm', 'minimal', 'bold']) }).parse(job.content);
    const bytes = await renderAutopilotLogo(content.vectors.markLight);
    const path = `${job.planned_id}/${job.id}.png`;
    const uploaded = await sb.storage.from('shop-media').upload(path, bytes, { contentType: 'image/png', upsert: true });
    if (uploaded.error) throw new Error('Logo opslaan mislukt');
    const vectors = content.vectors;
    const pack = { markLight: svgDataUri(vectors.markLight), markDark: svgDataUri(vectors.markDark), lockupLight: svgDataUri(vectors.lockupLight), lockupDark: svgDataUri(vectors.lockupDark), png: `/media/${path}` };
    const pages = [{ slug: 'over-ons', title: 'Over ons', body: content.about },
      ...LEGAL_TEMPLATES.map(p => ({ slug: p.slug, title: p.title, body: p.body(content.name, user.email ?? job.contact_email) })),
      ...SETUP_PAGES.map(p => ({ slug: p.slug, title: p.title, body: p.body(content.name, user.email ?? job.contact_email) }))];
    const saved = await sb.from('shop_autopilot_jobs').update({ content: { ...content, pages, logo_variants: pack } }).eq('id', job.id).eq('status', 'assembling');
    if (saved.error) throw saved.error;
    const done = await sb.rpc('complete_autopilot_shop', { _job: job.id });
    if (done.error) throw done.error;
    await sb.from('shop_autopilot_settings').update({ digital_per_week: DEFAULT_DIGITAL_PER_WEEK }).eq('shop_id', job.planned_id);
    await sb.from('shop_apps').upsert({ shop_id: job.planned_id, app_key: 'ai_maker', enabled: true, settings: {} }, { onConflict: 'shop_id,app_key' });
    return;
  }
  if (!job.shop_id) throw new Error('Winkel ontbreekt');
  const [{ data: shop }, { data: settings }] = await Promise.all([sb.from('shops').select('id,owner_id,name,language,primary_color').eq('id', job.shop_id).single(), sb.from('shop_autopilot_settings').select('*').eq('shop_id', job.shop_id).single()]);
  if (!shop || shop.owner_id !== job.user_id || !settings?.enabled || settings.revision !== job.revision) {
    await sb.from('shop_autopilot_jobs').update({ status: 'cancelled', reason: 'Eigenaar of planning gewijzigd.' }).eq('id', job.id); return;
  }
  if (job.kind === 'digital') {
    const format = job.language === 'ps' || job.language === 'fa' ? 'app' : 'pdf';
    if (!job.content) {
      const { generateDigital } = await import('./digital.server');
      const niche = job.niches[(job.slot - 1) % job.niches.length] ?? job.niches[0] ?? '';
      const previous = await sb.from('products').select('name').eq('shop_id', shop.id).eq('is_digital', true).order('created_at', { ascending: false }).limit(30);
      const product = await generateDigital({ language: job.language, format, prompt: `Maak een volledig origineel, nuttig digitaal product voor de richting ${niche}. Week ${job.period}, product ${job.slot}. Kies een planner, werkboek of checklist met echte inhoud. Vermijd deze bestaande titels: ${JSON.stringify(previous.data?.map(p => p.name) ?? [])}. Geen medische of oncontroleerbare claims.` });
      const content = { ...product, format };
      const saved = await sb.from('shop_autopilot_jobs').update({ content, status: 'assembling' }).eq('id', job.id).eq('status', 'generating');
      if (saved.error) throw new Error('OUTPUT_SAVE_FAILED');
      job.content = content;
    }
    const product = digitalContent.parse(job.content);
    const cover = await renderDigitalCover(product.title, product.content, shop.primary_color, job.language);
    const coverPath = `${shop.id}/${job.id}.png`;
    const image = await sb.storage.from('shop-media').upload(coverPath, cover, { contentType: 'image/png', upsert: true });
    if (image.error) throw new Error('Productafbeelding opslaan mislukt');
    let download: string | null = null;
    if (product.format === 'pdf') {
      const { printablePdf } = await import('./digital.server');
      const path = `${shop.id}/${job.id}.pdf`;
      const uploaded = await sb.storage.from('shop-media').upload(path, await printablePdf(product.title, product.content), { contentType: 'application/pdf', upsert: true });
      if (uploaded.error) throw new Error('PDF opslaan mislukt');
      download = `/media/${path}`;
    }
    const saved = await sb.rpc('complete_autopilot_digital', { _job: job.id, _product: product, _cover: `/media/${coverPath}`, ...(download ? { _download: download } : {}) });
    if (saved.error) throw saved.error;
    return;
  } else if (job.kind === 'social') {
    if (!job.content) {
      const [{ data: products }, { data: posts }] = await Promise.all([sb.from('products').select('id,name,description,price_cents').eq('shop_id', shop.id).eq('active', true).order('created_at').limit(200), sb.from('social_posts').select('product_id').eq('shop_id', shop.id).limit(1000)]);
      const used = new Set(posts?.map(p => p.product_id));
      const product = products?.find(p => !used.has(p.id));
      if (!product) { await sb.from('shop_autopilot_jobs').update({ status: 'completed', reason: 'Nog geen nieuw product voor een unieke post.', finished_at: new Date().toISOString() }).eq('id', job.id); return; }
      const { writeCaption } = await import('./growth.server');
      const caption = await writeCaption({ shop: shop.name, niche: job.niches.join(' · '), language: job.language, product: product.name, description: product.description, price: `€ ${(product.price_cents / 100).toFixed(2)}` });
      const content = { productId: product.id, ...caption };
      const saved = await sb.from('shop_autopilot_jobs').update({ content, status: 'assembling' }).eq('id', job.id).eq('status', 'generating');
      if (saved.error) throw new Error('OUTPUT_SAVE_FAILED');
      job.content = content;
    }
    const content = socialContent.parse(job.content);
    const saved = await sb.from('social_posts').upsert({ id: job.planned_id, shop_id: shop.id, product_id: content.productId, caption: content.caption, hashtags: content.hashtags, status: 'goedgekeurd', post_date: job.period, scheduled_at: amsterdamMorning(job.period), media_kinds: ['photo', 'video'] }, { onConflict: 'id' });
    if (saved.error) throw saved.error;
  }
  const completed = await sb.from('shop_autopilot_jobs').update({ status: 'completed', finished_at: new Date().toISOString() }).eq('id', job.id);
  if (completed.error) throw completed.error;
}

export async function runAutopilotQueue(input: { jobId?: string; limit?: number; scheduled: boolean }) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  if (input.scheduled) await populateRecurringJobs();
  const lease = crypto.randomUUID();
  const limit = Math.min(AUTOPILOT_BATCH_LIMIT, Math.max(1, input.limit ?? AUTOPILOT_BATCH_LIMIT));
  let completed = 0;
  try {
    for (let index = 0; index < limit; index++) {
      const claim = await sb.rpc('claim_autopilot_job', { _lease: lease, _scheduled: input.scheduled, ...(input.jobId ? { _job: input.jobId } : {}) });
      if (claim.error) throw new Error('Wachtrij claimen mislukt');
      if (!claim.data) break;
      const { data: job } = await sb.from('shop_autopilot_jobs').select('*').eq('id', claim.data).single();
      if (!job) throw new Error('Aanvraag ontbreekt');
      try { await processJob(job); completed++; }
      catch (error) {
        console.error('Autopilot job stopped', { job: job.id, error: error instanceof Error ? error.name : 'UnknownError', message: error instanceof Error ? error.message.slice(0, 500) : 'No diagnostic details' });
        const gateway = error instanceof GatewayError;
        const rate = gateway && error.httpStatus === 429;
        const stored = await sb.from('shop_autopilot_jobs').select('content').eq('id', job.id).single();
        const safeRetry = !!stored.data?.content && !gateway && job.attempts < 3;
        const reason = gateway ? `AI gestopt: ${error.code} (${error.httpStatus ?? 0}).` : error instanceof Error && error.message === 'OWNER_UNVERIFIED' ? 'Wacht op een bevestigde eigenaar.' : 'Verwerking niet afgerond; controle nodig.';
        const future = new Date(Date.now() + 3600000).toISOString();
        await sb.from('shop_autopilot_jobs').update({ status: rate ? 'queued' : safeRetry ? 'assembling' : 'paused', reason, next_attempt_at: future }).eq('id', job.id);
        if (gateway || !stored.data?.content) {
          await sb.from('shop_autopilot_runtime').update({ paused_reason: reason, resume_after: rate ? future : null }).eq('key', 'queue');
          break;
        }
      }
    }
    return { completed };
  } finally { await sb.from('shop_autopilot_runtime').update({ lease_owner: null, lease_until: null }).eq('key', 'queue').eq('lease_owner', lease); }
}

export async function runAutopilotDoctor(shard: number) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const key = `doctor-${shard}`, lease = crypto.randomUUID();
  const { data: locked } = await sb.from('shop_autopilot_runtime').update({ lease_owner: lease, lease_until: new Date(Date.now() + 600000).toISOString() }).eq('key', key).or(`lease_until.is.null,lease_until.lt.${new Date().toISOString()}`).select('key');
  if (!locked?.length) return { busy: true };
  try {
    const { data: settings } = await sb.from('shop_autopilot_settings').select('shop_id,last_doctor_at').eq('enabled', true).eq('doctor_enabled', true).order('last_doctor_at', { ascending: true, nullsFirst: true }).limit(1000);
    const candidates = settings?.filter(s => doctorShard(s.shop_id) === shard).slice(0, 50) ?? [];
    const { runMaintenance } = await import('./maintenance.server');
    const { runQualityCheck } = await import('./quality.server');
    let checked = 0;
    for (const item of candidates) {
      const result = await runMaintenance('doctor', item.shop_id);
      if ('busy' in result || 'paused' in result) break;
      if (!item.last_doctor_at || amsterdamDay(new Date(item.last_doctor_at)) !== amsterdamDay()) await runQualityCheck(item.shop_id);
      await sb.from('shop_autopilot_settings').update({ last_doctor_at: new Date().toISOString() }).eq('shop_id', item.shop_id);
      checked++;
    }
    return { checked };
  } finally { await sb.from('shop_autopilot_runtime').update({ lease_owner: null, lease_until: null }).eq('key', key).eq('lease_owner', lease); }
}

export async function continueOwnerSetup(requestId: string, ownerId: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const first = await sb.from('shop_autopilot_jobs').select('*').eq('id', requestId).eq('user_id', ownerId).eq('kind', 'onboarding').single();
  if (!first.data) throw new Error('Aanvraag niet beschikbaar.');
  if (first.data.status !== 'completed') {
    if (!first.data.content) return { waiting: true };
    await sb.from('shop_autopilot_jobs').update({ status: 'assembling', next_attempt_at: new Date().toISOString() }).eq('id', requestId).eq('user_id', ownerId);
    await runAutopilotQueue({ jobId: requestId, limit: 1, scheduled: false });
  }
  const done = await sb.from('shop_autopilot_jobs').select('shop_id,status').eq('id', requestId).eq('user_id', ownerId).single();
  if (!done.data?.shop_id || done.data.status !== 'completed') return { waiting: true };
  const [shop, prefs] = await Promise.all([sb.from('shops').select('id,owner_id,language,contact_email').eq('id', done.data.shop_id).single(), sb.from('shop_autopilot_settings').select('*').eq('shop_id', done.data.shop_id).single()]);
  if (!shop.data || shop.data.owner_id !== ownerId || !prefs.data?.enabled) return { waiting: true };
  const period = autopilotWeek();
  for (let slot = 1; slot <= prefs.data.digital_per_week; slot++) {
    const saved = await sb.from('shop_autopilot_jobs').insert({ user_id: ownerId, shop_id: shop.data.id, kind: 'digital', niches: prefs.data.niches, language: shop.data.language, contact_email: shop.data.contact_email ?? first.data.contact_email, period, slot, revision: prefs.data.revision });
    if (saved.error && saved.error.code !== '23505') throw saved.error;
  }
  const pending = await sb.from('shop_autopilot_jobs').select('id').eq('shop_id', shop.data.id).eq('user_id', ownerId).eq('kind', 'digital').eq('period', period).in('status', ['queued', 'assembling']).order('slot').limit(1).maybeSingle();
  // At most two work items per continuation: one saved identity and one digital product.
  if (pending.data) await runAutopilotQueue({ jobId: pending.data.id, limit: 1, scheduled: false });
  return { accepted: true };
}