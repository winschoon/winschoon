import {shopAccess} from './shop-access';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { publicClient } from './public.server';
import { cleanCode, isGaId } from './growth';
import type { Json } from '@/integrations/supabase/types';
const shopId = z.string().uuid();
export const getGrowth = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId }).parse(d)).handler(async ({ context, data }) => {
  const sb = context.supabase; await shopAccess(sb,data.shopId,'read');
  const [apps, mine, codes, subs, reviews, posts] = await Promise.all([
    sb.from('apps').select('*').order('sort'),
    sb.from('shop_apps').select('*').eq('shop_id', data.shopId),
    sb.from('discount_codes').select('*').eq('shop_id', data.shopId).order('created_at', { ascending: false }),
    sb.from('newsletter_subscribers').select('id,email,created_at').eq('shop_id', data.shopId).order('created_at', { ascending: false }).limit(1000),
    sb.from('reviews').select('id,name,rating,body,approved,created_at,product:products(name)').eq('shop_id', data.shopId).order('created_at', { ascending: false }).limit(200),
    sb.from('social_posts').select('*, product:products(name,slug,image_url,price_cents)').eq('shop_id', data.shopId).order('post_date', { ascending: false }).limit(30),
  ]);
  const media:Record<string,{photo?:string;video?:string}>={};
  const paths=(posts.data??[]).flatMap(p=>[p.photo_path,p.video_path].filter((path):path is string=>!!path&&path.startsWith(`${data.shopId}/social/${p.id}/`)&&/\/(photo\.png|video\.(webm|mp4))$/.test(path)));
  if(paths.length){const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const signed=await supabaseAdmin.storage.from('shop-media').createSignedUrls(paths,3600);for(const p of posts.data??[]){const photo=signed.data?.find(s=>s.path===p.photo_path)?.signedUrl;const video=signed.data?.find(s=>s.path===p.video_path)?.signedUrl;media[p.id]={...(photo?{photo}:{}),...(video?{video}:{})};}}
  return { apps: apps.data ?? [], shopApps: mine.data ?? [], codes: codes.data ?? [], subscribers: subs.data ?? [], reviews: reviews.data ?? [], posts: posts.data ?? [],media };
});
const settings = z.record(z.string().max(40), z.union([z.string().max(200), z.boolean()]));
export const setShopApp = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId, key: z.string().max(40), enabled: z.boolean(), settings: settings.optional() }).parse(d)).handler(async ({ context, data }) => {
  const sb = context.supabase; await shopAccess(sb,data.shopId,'owner');
  const { data: app } = await sb.from('apps').select('needs_setup').eq('key', data.key).maybeSingle();
  if (!app) throw new Error('Onbekende app');
  if (app.needs_setup && data.enabled) throw new Error('Deze app heeft eerst een koppeling nodig.');
  if (data.key === 'analytics' && data.settings) { const ga = data.settings['ga_id']; if (typeof ga === 'string' && ga && !isGaId(ga)) throw new Error('Gebruik een meet-ID zoals G-ABC123XYZ'); }
  const { error } = await sb.from('shop_apps').upsert({ shop_id: data.shopId, app_key: data.key, enabled: data.enabled, ...(data.settings ? { settings: data.settings as NonNullable<Json> } : {}), updated_at: new Date().toISOString() });
  if (error) throw new Error('Opslaan mislukt');
  return { ok: true };
});
export const saveDiscount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId, code: z.string().max(40), percent: z.number().int().min(1).max(90) }).parse(d)).handler(async ({ context, data }) => {
  await shopAccess(context.supabase,data.shopId,'edit');
  const code = cleanCode(data.code); if (code.length < 3) throw new Error('Code moet minstens 3 tekens hebben');
  const { error } = await context.supabase.from('discount_codes').insert({ shop_id: data.shopId, code, percent: data.percent });
  if (error) throw new Error(error.code === '23505' ? 'Deze code bestaat al' : 'Opslaan mislukt');
  return { ok: true };
});
export const toggleDiscount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(d)).handler(async ({ context, data }) => { const {data:record}=await context.supabase.from('discount_codes').select('shop_id').eq('id',data.id).maybeSingle();if(!record)throw new Error('Geen toegang');await shopAccess(context.supabase,record.shop_id,'edit'); await context.supabase.from('discount_codes').update({ active: data.active }).eq('id', data.id); return { ok: true }; });
export const moderateReview = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.string().uuid(), approved: z.boolean().nullable() }).parse(d)).handler(async ({ context, data }) => { const {data:record}=await context.supabase.from('reviews').select('shop_id').eq('id',data.id).maybeSingle();if(!record)throw new Error('Geen toegang');await shopAccess(context.supabase,record.shop_id,'edit');
  const r = data.approved === null ? await context.supabase.from('reviews').delete().eq('id', data.id) : await context.supabase.from('reviews').update({ approved: data.approved }).eq('id', data.id);
  if (r.error) throw new Error('Opslaan mislukt'); return { ok: true };
});
export const makeTodayPost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId }).parse(d)).handler(async ({ context, data }): Promise<{ ok: true } | { ok: false; error: string }> => {
  await shopAccess(context.supabase,data.shopId,'edit');
  const { createDailyPost } = await import('./growth.server');
  try { const r = await createDailyPost(data.shopId, false); return r.skipped ? { ok: false, error: 'Er is vandaag al een post, of je winkel heeft nog geen producten.' } : { ok: true as const }; }
  catch (e) { console.error('Daily post failed', e); return { ok: false as const, error: 'De AI kon nu geen tekst schrijven. Probeer het later opnieuw.' }; }
});
export const updatePost = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.string().uuid(), caption: z.string().max(2200), hashtags: z.string().max(500), status: z.enum(['concept','goedgekeurd','gepubliceerd']) }).parse(d)).handler(async ({ context, data }) => { const {data:record}=await context.supabase.from('social_posts').select('shop_id').eq('id',data.id).maybeSingle();if(!record)throw new Error('Geen toegang');await shopAccess(context.supabase,record.shop_id,'edit');
  const { id, ...patch } = data; const { error } = await context.supabase.from('social_posts').update(patch).eq('id', id); if (error) throw new Error('Opslaan mislukt'); return { ok: true };
});
export const getResults = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId }).parse(d)).handler(async ({ context, data }) => {
  const { data: r, error } = await context.supabase.rpc('shop_results', { _shop: data.shopId, _days: 30 }); if (error) throw new Error('Geen toegang'); return r as { visitors: number; views: number; carts: number; orders: number; revenue_cents: number; subscribers: number; referred_orders: number; best_products: { name: string; qty: number }[]; posts: { track_code: string; caption: string; post_date: string; orders: number; revenue_cents: number }[] };
});
export const getTips = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ shopId }).parse(d)).handler(async ({ context, data }) => {
  const sb = context.supabase; const { data: stats, error } = await sb.rpc('shop_results', { _shop: data.shopId, _days: 30 }); if (error) throw new Error('Geen toegang');
  const { data: shop } = await sb.from('shops').select('name').eq('id', data.shopId).single();
  const { writeTips } = await import('./growth.server');
  try { return { tips: await writeTips(stats, shop?.name ?? '') }; } catch (e) { console.error('Tips failed', e); return { tips: [] as string[], error: 'Tips zijn nu niet beschikbaar.' }; }
});
// Public
export const subscribeNewsletter = createServerFn({ method: 'POST' }).inputValidator(d => z.object({ shopId, email: z.string().trim().toLowerCase().email().max(200) }).parse(d)).handler(async ({ data }) => {
  const { error } = await publicClient().from('newsletter_subscribers').insert({ shop_id: data.shopId, email: data.email });
  return { ok: !error || error.code === '23505' };
});
export const submitReview = createServerFn({ method: 'POST' }).inputValidator(d => z.object({ shopId, productId: z.string().uuid(), name: z.string().trim().min(1).max(80), rating: z.number().int().min(1).max(5), body: z.string().trim().max(2000) }).parse(d)).handler(async ({ data }) => {
  const { error } = await publicClient().from('reviews').insert({ shop_id: data.shopId, product_id: data.productId, name: data.name, rating: data.rating, body: data.body }); return { ok: !error };
});
export const getReviews = createServerFn({ method: 'GET' }).inputValidator(d => z.object({ productId: z.string().uuid() }).parse(d)).handler(async ({ data }) => {
  const { data: rows } = await publicClient().from('reviews').select('id,name,rating,body,created_at').eq('product_id', data.productId).eq('approved', true).order('created_at', { ascending: false }).limit(50); return rows ?? [];
});
export const checkDiscount = createServerFn({ method: 'GET' }).inputValidator(d => z.object({ shopId, code: z.string().max(40) }).parse(d)).handler(async ({ data }) => {
  const { data: pct } = await publicClient().rpc('check_discount', { _shop: data.shopId, _code: cleanCode(data.code) }); return { percent: typeof pct === 'number' ? pct : null };
});
export const getPublicApps = createServerFn({ method: 'GET' }).inputValidator(d => z.object({ shopId }).parse(d)).handler(async ({ data }) => {
  const { data: rows } = await publicClient().from('shop_apps').select('app_key,settings').eq('shop_id', data.shopId).eq('enabled', true);
  const out: Record<string, { ga_id?: string }> = {};
  for (const r of rows ?? []) { const s = r.settings && typeof r.settings === 'object' && !Array.isArray(r.settings) ? r.settings : {}; const ga = (s as Record<string, unknown>)['ga_id']; out[r.app_key] = r.app_key === 'analytics' && typeof ga === 'string' && isGaId(ga) ? { ga_id: ga } : {}; }
  return out;
});
