import { GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { aboveMedian, amsterdamDay, cjPrice, CJ_MIN_PHYSICAL_PRICE_CENTS, EU_COUNTRIES, forbiddenClaims, nicheFit, placeholderQuery, qualityReasons, remainingCjQuota, restrictedCategory, RULE_CHECK_NOTE, shortTitle, SOLD_OUT_NOTE, workingDays } from './cj';
import { cjRequest, CjError, getCjToken, withCjLease } from './cj-api.server';
import { rewriteCjProduct, CjQualityRefusal } from './cj-quality.server';
import { GOOGLE_CATEGORY_IDS } from './google-taxonomy.server';
import { slugify } from './format';
import { refreshCjExchangeRate } from './cj-exchange.server';
import { cleanTitle, composeDescription, templateTexts } from './enrich';
import { improvePendingTexts } from './enrich.server';
import type { Database } from '@/integrations/supabase/types';
const BELOW_MEDIAN='Minder populair dan de mediaan van de zoekresultaten';
type Settings = Database['public']['Tables']['cj_settings']['Row'];
const listingSchema = z.object({ content: z.array(z.object({ productList: z.array(z.object({ id: z.string(), nameEn: z.string(), bigImage: z.string().optional(), listedNum: z.coerce.number().optional() }).passthrough()) })) });
const detailSchema = z.object({ productNameEn: z.string().optional(), description: z.string().optional(), productImage: z.string().optional(), productImageSet: z.array(z.string()).optional(), variants: z.array(z.object({ vid: z.string(), variantSellPrice: z.coerce.number(), variantImage: z.string().nullable().optional() }).passthrough()) }).passthrough();
const stocksSchema = z.array(z.object({ countryCode: z.string(), totalInventoryNum: z.number() }));
const freightSchema = z.array(z.object({ logisticName: z.string(), logisticPrice: z.number(), logisticAging: z.string(), taxesFee: z.number().optional(), clearanceOperationFee: z.number().optional(), totalPostageFee: z.number().optional() }));
function daysOf(value: string) { const values = value.match(/\d+/g)?.map(Number); return values?.length ? Math.max(...values) : null; }
function imageAllowed(value: string) { try { const u = new URL(value); return u.protocol === 'https:' && (u.hostname.endsWith('.aliyuncs.com') || u.hostname === 'cjdropshipping.com' || u.hostname.endsWith('.cjdropshipping.com')); } catch { return false; } }
async function storeImage(url: string, shopId: string) {
  if (!imageAllowed(url)) return null;
  const res = await fetch(url, { redirect: 'manual' }); if (!res.ok) return null;
  const mime = res.headers.get('content-type')?.split(';')[0] ?? ''; if (!['image/jpeg','image/png','image/webp'].includes(mime)) return null;
  if (Number(res.headers.get('content-length')) > 5000000) return null;
  const bytes = new Uint8Array(await res.arrayBuffer()); if (bytes.length > 5000000) return null;
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const path = `${shopId}/${crypto.randomUUID()}.${mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'}`;
  const { error } = await sb.storage.from('shop-media').upload(path, bytes, { contentType: mime }); if (error) return null;
  return '/media/' + path;
}
function safeFailure(e: unknown) {
  if (e instanceof CjError) return `CJ-fout (${e.status}/${e.cjCode})`;
  if (e instanceof GatewayError) return `AI gestopt (${e.httpStatus ?? 0}, ${e.code})`;
  return 'Verwerking mislukt; controleer instellingen en probeer handmatig opnieuw.';
}

type Candidate = { id: string; nameEn: string; bigImage?: string | undefined };
type Evaluated = { pid: string; vid: string; name: string; description: string; category: string | null; google: string | null; image: string; extra: string[]; price: number; days: number | null; cost: number; shipping: number; stock: number; origin: string; destination: string; logistic: string; ruleChecked: boolean };
const RESTRICTED = 'Beperkte categorie (elektronica met CE-bewijs, voeding, cosmetica, medisch of wapens)';
function aiUnavailable(e: unknown) { return e instanceof GatewayError || (e instanceof Error && e.message === 'AI timeout'); }
function withTimeout<T>(p: Promise<T>, ms: number) { return Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI timeout')), ms))]); }
function productFields(v: Evaluated) {
  return { name:v.name, description:v.description, ...(v.category ? { category:v.category } : {}), image_url:v.image, google_product_category:v.google, price_cents:v.price, supplier:'CJ Dropshipping', cj_product_id:v.pid, cj_variant_id:v.vid, cj_verified_at:new Date().toISOString(), cj_cost_cents:v.cost, cj_shipping_cents:v.shipping, cj_stock:v.stock, cj_origin:v.origin, cj_destination:v.destination, cj_logistic:v.logistic, cj_stock_checked_at:new Date().toISOString(), delivery_days:v.days, extra_image_urls:v.extra, text_pending:v.ruleChecked, quality_reason:null, quality_checked_at:new Date().toISOString() };
}
async function nicheTerms(shopId: string, s: Settings) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data } = await sb.from('shops').select('menu,niche').eq('id',shopId).single();
  const menu = Array.isArray(data?.menu) ? data.menu.filter((m): m is string => typeof m === 'string').flatMap(m => m.split('>')) : [];
  return [...s.keywords, ...menu, ...(data?.niche ? [data.niche] : [])];
}

/** Bounded supplier requests: Zorgkast may try two alternatives when the first variant is sold out. */
async function stockedVariant(
 variants: Array<{vid:string;variantSellPrice:number;variantImage?:string|null|undefined}>,
 s:Settings,call:(path:string,body?:unknown)=>Promise<unknown>,limit:number,
){
 for(const variant of variants.filter(v=>v.variantSellPrice>0).slice(0,limit)){
  const stock=stocksSchema.parse(await call('product/stock/queryByVid?vid='+encodeURIComponent(variant.vid)));
  const eligible=stock.filter(w=>w.totalInventoryNum>=s.min_stock);
  const warehouse=(s.prefer_eu?eligible.find(w=>EU_COUNTRIES.has(w.countryCode)):undefined)??eligible[0];
  if(warehouse)return {variant,warehouse};
 }
 return null;
}

/** Full supplier and quality check. Nothing is stored unless it passes; rejections are only logged. */
async function evaluateCandidate(s: Settings, call: (path: string, body?: unknown) => Promise<unknown>, candidate: Candidate): Promise<{ ok: false; reason: string } | { ok: true; product: Evaluated }> {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  if (forbiddenClaims(candidate.nameEn)) return { ok:false, reason:'Verboden product of merkaanspraak' };
  const detail = detailSchema.parse(await call('product/query?pid=' + encodeURIComponent(candidate.id)));
  if (forbiddenClaims(JSON.stringify(detail))) return { ok:false, reason:'Verboden product of merkaanspraak' };
  const categoryText = `${candidate.nameEn} ${detail.productNameEn ?? ''} ${String((detail as Record<string,unknown>)['categoryName'] ?? '')}`;
  if (restrictedCategory(categoryText)) return { ok:false, reason:RESTRICTED };
  // Enforce shop relevance for both AI and rule checks, before expensive supplier calls.
  // A placeholder's own name must not authorize an unrelated replacement.
  if (!nicheFit(categoryText, await nicheTerms(s.shop_id, s))) return { ok:false, reason:'Past niet bij de niche van de winkel' };
  if (!detail.variants.some(v => v.variantSellPrice > 0)) return { ok:false, reason:'Geen prijs' };
  const { data: shop } = await sb.from('shops').select('language,slug').eq('id',s.shop_id).single(); if (!shop) throw new Error('Shop not found');
  const stocked=await stockedVariant(detail.variants,s,call,shop.slug==='zorgkast'?3:1);
  if (!stocked) return { ok:false, reason:'Onvoldoende voorraad' };
  const {variant,warehouse}=stocked;
  const freight = freightSchema.parse(await call('logistic/freightCalculate',{ startCountryCode:warehouse.countryCode,endCountryCode:s.destination_country,products:[{ vid:variant.vid,quantity:1 }] }));
  const quote = freight.filter(q => { const d = daysOf(q.logisticAging); return d !== null && workingDays(d) <= s.max_delivery_days; }).sort((a,b) => a.logisticPrice-b.logisticPrice)[0];
  if (!quote) return { ok:false, reason:`Levertijd langer dan ${s.max_delivery_days} werkdagen` };
  const calendar = daysOf(quote.logisticAging); const days = calendar === null ? null : workingDays(calendar);
  const shipping = quote.totalPostageFee ?? (quote.logisticPrice + (quote.taxesFee ?? 0) + (quote.clearanceOperationFee ?? 0));
  const price = cjPrice(variant.variantSellPrice,shipping,s.usd_to_eur,s.margin_multiplier);
  if (price < CJ_MIN_PHYSICAL_PRICE_CENTS) return { ok:false, reason:'Verkoopprijs onder €15 inclusief verzending' };
  const images = [...new Set([variant.variantImage,detail.productImage,...(detail.productImageSet ?? []),candidate.bigImage].filter((v):v is string => typeof v === 'string' && imageAllowed(v)))].slice(0,5);
  if (!images.length) return { ok:false, reason:'Geen productfoto' };
  const plain = (detail.description ?? '').replace(/<[^>]*>/g,' ').replace(/[ \t]+/g,' ').trim().slice(0,2000);
  let title = shortTitle(detail.productNameEn || candidate.nameEn), description = plain, category: string | null = null, google: string | null = null, imageIndex = 0, ruleChecked = false;
  try {
    const ai = await withTimeout(rewriteCjProduct(detail,shop.language,days,images), 45000);
    if (ai.forbidden || forbiddenClaims(ai.description) || forbiddenClaims(ai.title)) return { ok:false, reason:ai.reason || 'Verboden product of merkaanspraak' };
    title = ai.title || title; description = ai.description || description; category = ai.product_type || null; google = GOOGLE_CATEGORY_IDS.has(ai.google_category) ? ai.google_category : null; imageIndex = ai.image_index;
  } catch (e) {
    if (e instanceof CjQualityRefusal) return { ok:false, reason:'AI-kwaliteitscontrole weigerde dit product' };
    if (!aiUnavailable(e)) throw e;
    // AI unavailable (402, 429, timeout): rule-based check instead of stopping.
    ruleChecked = true;
  }
  title = cleanTitle(title);
  if (ruleChecked) description = composeDescription(templateTexts({ title, supplierText: plain, days, physical: true }));
  const image = await storeImage(images[imageIndex] ?? images[0]!, s.shop_id) ?? (imageIndex ? await storeImage(images[0]!, s.shop_id) : null);
  const extra: string[] = []; for (const url of images.filter((_, i) => i !== imageIndex).slice(0, 5)) { const stored = await storeImage(url, s.shop_id); if (stored) extra.push(stored); }
  const reasons = qualityReasons({ title,popular:true,stock:warehouse.totalInventoryNum,days,price,image:image ?? '',forbidden:false },s);
  if (reasons.length) return { ok:false, reason:reasons.join('; ') };
  return { ok:true, product:{ pid:candidate.id, vid:variant.vid, name:title, description, category, google, image:image!, extra, price, days, cost:Math.round(variant.variantSellPrice*s.usd_to_eur*100), shipping:Math.round(shipping*s.usd_to_eur*100), stock:warehouse.totalInventoryNum, origin:warehouse.countryCode, destination:s.destination_country, logistic:quote.logisticName, ruleChecked } };
}
/** One placeholder (no CJ link) per run: search CJ by title, link the first match that passes. After 3 tries it stays concept. */
async function matchPlaceholder(s: Settings, token: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: p } = await sb.from('products').select('id,name,category,cj_match_attempts,active').eq('shop_id',s.shop_id).eq('is_digital',false).eq('is_affiliate',false).is('cj_product_id',null).lt('cj_match_attempts',3).order('created_at').limit(1).maybeSingle();
  if (!p) return;
  const attempt = p.cj_match_attempts; const bump = await sb.from('products').update({ cj_match_attempts:attempt+1 }).eq('id',p.id); if (bump.error) return;
  const keyWord = placeholderQuery(p.name, attempt); if (!keyWord) return;
  const call = (path: string, body?: unknown) => cjRequest(path, token, body);
  const listings = listingSchema.parse(await call('product/listV2?' + new URLSearchParams({ page:'1', size:'10', keyWord }))).content.flatMap(c => c.productList);
  const { data: used } = await sb.from('products').select('cj_product_id').eq('shop_id',s.shop_id).in('cj_product_id',listings.map(l => l.id).length ? listings.map(l => l.id) : ['-']);
  const taken = new Set((used ?? []).map(u => u.cj_product_id));
  for (const candidate of listings.filter(l => !taken.has(l.id)).slice(0,3)) {
    const verdict = await evaluateCandidate(s, call, candidate);
    await sb.from('cj_imports').insert({ shop_id:s.shop_id, pid:candidate.id, status:verdict.ok ? 'published' : 'rejected', reason:verdict.ok ? (verdict.product.ruleChecked ? RULE_CHECK_NOTE : 'Gekoppeld aan bestaand product') : verdict.reason, ...(verdict.ok ? { vid:verdict.product.vid, product_id:p.id } : {}) });
    if (!verdict.ok) continue;
    const fields = productFields({ ...verdict.product, category:verdict.product.category || 'Overig' });
    const linked = await sb.from('products').update(fields).eq('id',p.id); if (linked.error) return;
    await sb.from('products').update({ active:true }).eq('id',p.id);
    return;
  }
}
/** Daily stock check: sold-out or removed CJ products go to concept; they return automatically when stock is back. */
async function checkCjStock(token: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const since = new Date(Date.now() - 20 * 3600000).toISOString();
  const { data: rows } = await sb.from('products').select('id,cj_variant_id,active,quality_reason').eq('is_digital',false).not('cj_variant_id','is',null).not('quality_checked_at','is',null).or(`active.eq.true,quality_reason.eq.${SOLD_OUT_NOTE}`).or(`cj_stock_checked_at.is.null,cj_stock_checked_at.lt.${since}`).limit(5);
  for (const p of rows ?? []) {
    let total = 0;
    try { total = stocksSchema.parse(await cjRequest('product/stock/queryByVid?vid=' + encodeURIComponent(p.cj_variant_id!), token)).reduce((n, w) => n + w.totalInventoryNum, 0); }
    catch (e) { if (!(e instanceof CjError) || e.status !== 200) throw e; total = 0; } // API-level error: product removed at CJ.
    const now = new Date().toISOString();
    if (total <= 0) await sb.from('products').update({ active:false, quality_reason:SOLD_OUT_NOTE, cj_stock:0, cj_stock_checked_at:now }).eq('id',p.id);
    else if (p.quality_reason === SOLD_OUT_NOTE) { await sb.from('products').update({ quality_reason:null, cj_stock:total, cj_stock_checked_at:now }).eq('id',p.id); await sb.from('products').update({ active:true }).eq('id',p.id); }
    else await sb.from('products').update({ cj_stock:total, cj_stock_checked_at:now }).eq('id',p.id);
  }
}
async function processImport(s: Settings, token: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: pending, error: pendingError } = await sb.from('cj_runs').select('*').eq('shop_id',s.shop_id).eq('kind','import').in('status',['retry','running']).order('created_at').limit(1).maybeSingle();
  if(pendingError)throw new Error('Run queue unavailable');
  if(pending?.next_attempt_at && Date.parse(pending.next_attempt_at)>Date.now())return;
  const created = pending ? {data:pending,error:null} : await sb.from('cj_runs').insert({shop_id:s.shop_id}).select('*').single();
  const run=created.data; if(created.error || !run)throw new Error('Run log unavailable');
  let imported = 0, published = 0, rejected = 0, reason: string | null = null;
  let reservation: string | null = run.reservation_id;
  const {data: resumed}=reservation?await sb.from('cj_imports').select('*').eq('id',reservation).single():{data:null};
  const call=(path:string,body?:unknown)=>cjRequest(path,token,body,run.id);
  let retryAt:string|null=null;
  let failed = false;
  let draftProductId: string | null = null;
  try {
    const { count, error: countError } = await sb.from('cj_imports').select('id', { count: 'exact', head: true }).eq('shop_id',s.shop_id).eq('import_day',amsterdamDay()).not('product_id','is',null); if (countError) throw new Error('Quota unavailable');
    const {count:attempts,error:attemptError}=await sb.from('cj_imports').select('id',{count:'exact',head:true}).eq('shop_id',s.shop_id).eq('import_day',amsterdamDay());if(attemptError)throw new Error('Attempt budget unavailable');
    const {count:seen,error:seenError}=await sb.from('cj_imports').select('id',{count:'exact',head:true}).eq('shop_id',s.shop_id).eq('import_day',amsterdamDay()).eq('reason',BELOW_MEDIAN);if(seenError)throw new Error('Attempt budget unavailable');
    if (!resumed && (!remainingCjQuota(count ?? 0,s.daily_target) || (attempts??0)-(seen??0)>=s.daily_target*6)) { reason = `Dagdoel ${s.daily_target} of selectiebudget bereikt`; return; }
    if (s.usd_to_eur <= 0) { reason = 'Stel eerst de USD/EUR-koers in'; return; }
    const {count:everSeen,error:everError}=await sb.from('cj_imports').select('id',{count:'exact',head:true}).eq('shop_id',s.shop_id);if(everError)throw new Error('Attempt budget unavailable');
    // Page through all candidates ever seen, so earlier days' products do not pin the search to page one.
    const index = Math.max(0,(everSeen ?? 0)-(resumed?1:0));
    const query = new URLSearchParams({ page: String(1+Math.floor(index/20)), size: '20', startWarehouseInventory: String(s.min_stock), verifiedWarehouse: '1' });
    const keyword = s.keywords[index % Math.max(1,s.keywords.length)]; const category = s.category_ids[index % Math.max(1,s.category_ids.length)];
    if (keyword) query.set('keyWord',keyword); if (category) query.set('categoryId',category);
    if (!keyword && !category) { reason = 'Geen niche ingesteld'; return; }
    if (s.prefer_eu) query.set('countryCode',s.destination_country);
    let listings = listingSchema.parse(await call('product/listV2?' + query)).content.flatMap(c => c.productList);
    if (!listings.length && s.prefer_eu) { query.delete('countryCode'); listings = listingSchema.parse(await call('product/listV2?' + query)).content.flatMap(c => c.productList); }
    if (!listings.length) { query.delete('verifiedWarehouse'); query.delete('startWarehouseInventory'); listings = listingSchema.parse(await call('product/listV2?' + query)).content.flatMap(c => c.productList); }
    const { data: old, error: oldError } = await sb.from('cj_imports').select('pid').eq('shop_id',s.shop_id).in('pid',listings.map(p => p.id)); if (oldError) throw new Error('Dedup unavailable');
    const known = new Set((old ?? []).map(p => p.pid)); const candidate = resumed ? listings.find(p=>p.id===resumed.pid) ?? {id:resumed.pid,nameEn:'CJ product'} : listings.find(p => !known.has(p.id) && aboveMedian(p.listedNum ?? 0, listings.map(l => l.listedNum ?? 0)));
    if (!candidate) { const skipped=await sb.from('cj_imports').insert(listings.filter(p=>!known.has(p.id)).map(p=>({shop_id:s.shop_id,pid:p.id,status:'rejected',reason:BELOW_MEDIAN})));if(skipped.error)throw new Error('Skip log failed'); reason = 'Geen nieuwe populaire producten op deze pagina'; return; }
    const reservedResult=resumed?{data:resumed,error:null}:await sb.from('cj_imports').insert({shop_id:s.shop_id,pid:candidate.id}).select('id').single();
    const reserved=reservedResult.data;if(reservedResult.error||!reserved)throw new Error('Reservation failed');reservation=reserved.id;
    const checkpoint=await sb.from('cj_runs').update({reservation_id:reservation,status:'running'}).eq('id',run.id);if(checkpoint.error)throw new Error('Candidate checkpoint failed');
    const verdict = await evaluateCandidate(s, call, candidate);
    if (!verdict.ok) { rejected++; reason = verdict.reason; const r = await sb.from('cj_imports').update({ status:'rejected',reason }).eq('id',reserved.id); if (r.error) throw new Error('Progress save failed'); return; }
    const v = verdict.product; const productId = resumed?.product_id ?? crypto.randomUUID(); draftProductId = productId;
    const fields = productFields(v);
    const saved = resumed?.product_id ? await sb.from('products').update({ ...fields, active:false }).eq('id',productId) : await sb.from('products').insert({ id:productId, shop_id:s.shop_id, slug:(slugify(v.name).slice(0,60)||'cj-product')+'-'+productId.slice(0,8), ...fields, active:false });
    if (saved.error) throw new Error('Product save failed'); imported++;
    if (s.auto_publish) { const activated = await sb.from('products').update({ active:true }).eq('id',productId); if (activated.error) throw new Error('Publish failed'); published++; }
    reason = v.ruleChecked ? RULE_CHECK_NOTE : null;
    const completed = await sb.from('cj_imports').update({ vid:v.vid,product_id:productId,status:published ? 'published' : 'draft',reason }).eq('id',reserved.id); if (completed.error) throw new Error('Progress save failed');
  } catch(e) {
    failed = true;
    retryAt=e instanceof CjError && e.status===429 ? e.retryAt ?? new Date(Date.now()+2000).toISOString() : null;
    reason = retryAt ? `CJ-limiet; hervat vanaf opgeslagen stap na ${retryAt}` : safeFailure(e);
    if(draftProductId)await sb.from('products').update({quality_reason:reason,active:false}).eq('id',draftProductId);
    if (reservation) await sb.from('cj_imports').update({ status:retryAt?'retry':'error',reason }).eq('id',reservation);
    const terminalAi = false;
    const terminalCj = e instanceof CjError && [401,402,403].includes(e.status);
    if (terminalAi || terminalCj) { const rateLimited=(e instanceof CjError && e.status===429)||(e instanceof GatewayError && e.httpStatus===429); await sb.from('cj_runtime').update({ paused_reason:reason,paused_until:rateLimited?new Date(Date.now()+3600000).toISOString():null }).eq('key','worker'); await sb.from('cj_settings').update({ paused_reason:reason }).eq('shop_id',s.shop_id); }
    await sb.from('cj_runs').update({ status:'error',errors:1,reason,imported,published,rejected,finished_at:new Date().toISOString() }).eq('id',run.id);
    return;
  } finally {
    await sb.from('cj_runs').update({ status:retryAt?'retry':failed?'error':'completed',next_attempt_at:retryAt,errors:failed&&!retryAt?1:0,imported,published,rejected,reason,finished_at:retryAt?null:new Date().toISOString() }).eq('id',run.id);
    const queued=await sb.rpc('cj_finalize_batches');if(queued.error)await sb.from('cj_runs').insert({shop_id:s.shop_id,kind:'social',status:'error',errors:1,reason:'Dagimport klaar maar sociale planning niet opgeslagen',finished_at:new Date().toISOString()});
  }
}
export async function runCjImport(shopId?: string) {
  return withCjLease(async () => {
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    await refreshCjExchangeRate();
    const { data: runtime } = await sb.from('cj_runtime').select('paused_reason,paused_until').eq('key','worker').single();
    if(runtime?.paused_reason){
      if(!runtime.paused_until || Date.parse(runtime.paused_until)>Date.now())return {paused:runtime.paused_reason};
      // An owner-triggered run may lift the expired pause for its own shop only; the scheduled run lifts the shared pause.
      if(shopId)await sb.from('cj_settings').update({paused_reason:null}).eq('shop_id',shopId).eq('paused_reason',runtime.paused_reason);
      else{await sb.from('cj_runtime').update({paused_reason:null,paused_until:null}).eq('key','worker');await sb.from('cj_settings').update({paused_reason:null}).eq('paused_reason',runtime.paused_reason);}
    }
    await sb.from('cj_runs').update({status:'retry',reason:'Onderbroken import hervat vanaf opgeslagen CJ-stap'}).eq('kind','import').eq('status','running').lt('created_at',new Date(Date.now()-900000).toISOString());
    const {data:waiting}=shopId?{data:null}:await sb.from('cj_runs').select('shop_id').eq('kind','import').eq('status','retry').or(`next_attempt_at.is.null,next_attempt_at.lte.${new Date().toISOString()}`).order('created_at').limit(1).maybeSingle();
    const selectedShop=shopId??waiting?.shop_id;
    const result=selectedShop?await sb.from('cj_settings').select('*').eq('shop_id',selectedShop).eq('enabled',true).is('paused_reason',null).limit(1):await sb.rpc('cj_next_import_shop');
    if(result.error)throw new Error('CJ settings unavailable');const s=result.data?.[0];if(!s)return {idle:true};
    // Rotate fairly through enabled shops; each run processes just one candidate.
    await sb.from('cj_settings').update({ updated_at:new Date().toISOString() }).eq('shop_id',s.shop_id);
    try { const token=await getCjToken(); await processImport(s,token); await matchPlaceholder(s,token); await checkCjStock(token); await improvePendingTexts(3).catch(() => undefined); } catch(e) {
      const reason=safeFailure(e);
      if(e instanceof CjError&&e.status===429){
        await sb.from('cj_runs').update({status:'retry',next_attempt_at:e.retryAt,reason:`CJ-limiet; hervat na ${e.retryAt??'herstel'}`}).eq('shop_id',s.shop_id).eq('kind','import').in('status',['retry','running']);
      }else{
        await sb.from('cj_runtime').update({paused_reason:reason,paused_until:null}).eq('key','worker');
        await sb.from('cj_runs').insert({shop_id:s.shop_id,status:'error',errors:1,reason,finished_at:new Date().toISOString()});
      }
    }
    return { processed:true };
  });
}
/** Owner pasted a CJ product link: same supplier and quality checks as the autopilot; nothing is saved unless it passes. */
export async function importCjLink(shopId: string, pid: string) {
  const result = await withCjLease(async () => {
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    const { data: s } = await sb.from('cj_settings').select('*').eq('shop_id', shopId).maybeSingle();
    if (!s) return { ok: false as const, reason: 'Zet eerst CJ Autopilot aan voor deze winkel' };
    const { data: dup } = await sb.from('products').select('id').eq('shop_id', shopId).eq('cj_product_id', pid).limit(1);
    if (dup?.length) return { ok: false as const, reason: 'Dit product staat al in je winkel' };
    const token = await getCjToken();
    const verdict = await evaluateCandidate(s, (path, body) => cjRequest(path, token, body), { id: pid, nameEn: '' });
    await sb.from('cj_imports').insert({ shop_id: shopId, pid, status: verdict.ok ? 'published' : 'rejected', reason: verdict.ok ? (verdict.product.ruleChecked ? RULE_CHECK_NOTE : 'Toegevoegd via link') : verdict.reason, ...(verdict.ok ? { vid: verdict.product.vid } : {}) });
    if (!verdict.ok) return verdict;
    const id = crypto.randomUUID(), v = verdict.product;
    const saved = await sb.from('products').insert({ id, shop_id: shopId, slug: (slugify(v.name).slice(0, 60) || 'cj-product') + '-' + id.slice(0, 8), ...productFields(v), active: false });
    if (saved.error) throw new Error('Product opslaan mislukt');
    await sb.from('products').update({ active: true }).eq('id', id);
    return { ok: true as const, id, pending: v.ruleChecked };
  });
  if ('busy' in result) return { ok: false as const, reason: 'CJ is even bezig; probeer het over een minuut opnieuw' };
  return result;
}
