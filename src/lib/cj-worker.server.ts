import { GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { aboveMedian, amsterdamDay, cjPrice, EU_COUNTRIES, forbiddenClaims, qualityReasons, remainingCjQuota, restrictedCategory, workingDays } from './cj';
import { cjRequest, CjError, getCjToken, withCjLease } from './cj-api.server';
import { rewriteCjProduct, CjQualityRefusal } from './cj-quality.server';
import { GOOGLE_CATEGORY_IDS } from './google-taxonomy.server';
import { slugify } from './format';
import { refreshCjExchangeRate } from './cj-exchange.server';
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
    if (forbiddenClaims(candidate.nameEn)) { rejected++; reason = 'Verboden product of merkaanspraak'; await sb.from('cj_imports').update({ status:'rejected',reason }).eq('id',reserved.id); return; }
    const detail = detailSchema.parse(await call('product/query?pid=' + encodeURIComponent(candidate.id)));
    if (forbiddenClaims(JSON.stringify(detail))) { rejected++; reason='Verboden product of merkaanspraak'; await sb.from('cj_imports').update({status:'rejected',reason}).eq('id',reserved.id); return; }
    if (restrictedCategory(`${candidate.nameEn} ${detail.productNameEn ?? ''} ${String((detail as Record<string,unknown>)['categoryName'] ?? '')}`)) { rejected++; reason='Beperkte categorie (elektronica met CE-bewijs, voeding, cosmetica, medisch of wapens)'; await sb.from('cj_imports').update({status:'rejected',reason}).eq('id',reserved.id); return; }
    const variant = detail.variants.find(v => v.variantSellPrice > 0); if (!variant) { rejected++; reason='Geen prijs'; await sb.from('cj_imports').update({status:'rejected',reason}).eq('id',reserved.id); return; }
    const stock = stocksSchema.parse(await call('product/stock/queryByVid?vid=' + encodeURIComponent(variant.vid)));
    const eligible = stock.filter(w => w.totalInventoryNum >= s.min_stock);
    const warehouse = (s.prefer_eu ? eligible.find(w => EU_COUNTRIES.has(w.countryCode)) : undefined) ?? eligible[0];
    if (!warehouse) { rejected++; reason = 'Onvoldoende voorraad'; await sb.from('cj_imports').update({ status:'rejected',reason }).eq('id',reserved.id); return; }
    const freight = freightSchema.parse(await call('logistic/freightCalculate',{ startCountryCode:warehouse.countryCode,endCountryCode:s.destination_country,products:[{ vid:variant.vid,quantity:1 }] }));
    const quote = freight.filter(q => { const d = daysOf(q.logisticAging); return d !== null && workingDays(d) <= s.max_delivery_days; }).sort((a,b) => a.logisticPrice-b.logisticPrice)[0];
    if (!quote) { rejected++; reason = 'Levertijd langer dan 15 werkdagen'; await sb.from('cj_imports').update({ status:'rejected',reason }).eq('id',reserved.id); return; }
    const calendar = daysOf(quote.logisticAging); const days = calendar === null ? null : workingDays(calendar);
    const shipping = quote.totalPostageFee ?? (quote.logisticPrice + (quote.taxesFee ?? 0) + (quote.clearanceOperationFee ?? 0));
    const price = cjPrice(variant.variantSellPrice,shipping,s.usd_to_eur,s.margin_multiplier);
    const images = [...new Set([variant.variantImage,detail.productImage,...(detail.productImageSet ?? []),candidate.bigImage].filter((v):v is string => typeof v === 'string' && imageAllowed(v)))].slice(0,5);
    if (!images.length) { rejected++; reason='Geen productfoto'; await sb.from('cj_imports').update({status:'rejected',reason}).eq('id',reserved.id); return; }
    draftProductId=resumed?.product_id??crypto.randomUUID();
    const initial=resumed?.product_id?{error:null}:await sb.from('products').insert({id:draftProductId,shop_id:s.shop_id,name:candidate.nameEn.slice(0,200),slug:(slugify(candidate.nameEn).slice(0,60)||'cj-product')+'-'+draftProductId.slice(0,8),description:(detail.description??'').replace(/<[^>]*>/g,'').slice(0,2000),price_cents:price,active:false,supplier:'CJ Dropshipping',cj_product_id:candidate.id,cj_variant_id:variant.vid,cj_verified_at:new Date().toISOString(),cj_cost_cents:Math.round(variant.variantSellPrice*s.usd_to_eur*100),cj_shipping_cents:Math.round(shipping*s.usd_to_eur*100),cj_stock:warehouse.totalInventoryNum,cj_origin:warehouse.countryCode,cj_destination:s.destination_country,cj_logistic:quote.logisticName,delivery_days:days,quality_reason:'AI-kwaliteitscontrole nog niet voltooid'});
    if(initial.error)throw new Error('Draft save failed');imported++;
    await sb.from('cj_imports').update({product_id:draftProductId,vid:variant.vid,status:'draft'}).eq('id',reserved.id);
    const { data: shop } = await sb.from('shops').select('language').eq('id',s.shop_id).single(); if (!shop) throw new Error('Shop not found');
    const ai = await rewriteCjProduct(detail,shop.language,days,images);
    if (ai.forbidden || forbiddenClaims(ai.description) || forbiddenClaims(ai.title)) { rejected++; reason = ai.reason || 'Verboden product of merkaanspraak'; await sb.from('products').delete().eq('id',draftProductId); imported--; await sb.from('cj_imports').update({ status:'rejected',reason }).eq('id',reserved.id); return; }
    const selectedImage = images[ai.image_index]; const image = selectedImage ? await storeImage(selectedImage,s.shop_id) : null;
    // CJ's documented product API supplies no independently verifiable product rating. Never invent one.
    const reasons = qualityReasons({ title:ai.title,popular:true,stock:warehouse.totalInventoryNum,days,price,image:image ?? '',forbidden:false },s);
    reason = reasons.length ? reasons.join('; ') : null;
    const productId = draftProductId;
    const saved = await sb.from('products').update({name:ai.title || candidate.nameEn,description:ai.description,category:ai.product_type,image_url:image,google_product_category:GOOGLE_CATEGORY_IDS.has(ai.google_category)?ai.google_category:null,quality_reason:reason,quality_checked_at:reasons.length?null:new Date().toISOString()}).eq('id',productId);
    if (saved.error) throw new Error('Product save failed');
    if (!reasons.length && s.auto_publish) { const activated = await sb.from('products').update({ active:true }).eq('id',productId); if (activated.error) throw new Error('Publish failed'); published++; }
    const completed = await sb.from('cj_imports').update({ vid:variant.vid,product_id:productId,status:published ? 'published' : 'draft',reason }).eq('id',reserved.id); if (completed.error) throw new Error('Progress save failed');
  } catch(e) {
    failed = true;
    retryAt=e instanceof CjError && e.status===429 ? e.retryAt ?? new Date(Date.now()+2000).toISOString() : null;
    reason = retryAt ? `CJ-limiet; hervat vanaf opgeslagen stap na ${retryAt}` : safeFailure(e);
    if(draftProductId)await sb.from('products').update({quality_reason:reason,active:false}).eq('id',draftProductId);
    if (reservation) await sb.from('cj_imports').update({ status:retryAt?'retry':'error',reason }).eq('id',reservation);
    const terminalAi = e instanceof GatewayError || e instanceof CjQualityRefusal;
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
      await sb.from('cj_runtime').update({paused_reason:null,paused_until:null}).eq('key','worker');await sb.from('cj_settings').update({paused_reason:null}).eq('paused_reason',runtime.paused_reason);
    }
    await sb.from('cj_runs').update({status:'retry',reason:'Onderbroken import hervat vanaf opgeslagen CJ-stap'}).eq('kind','import').eq('status','running').lt('created_at',new Date(Date.now()-900000).toISOString());
    const {data:waiting}=shopId?{data:null}:await sb.from('cj_runs').select('shop_id').eq('kind','import').eq('status','retry').or(`next_attempt_at.is.null,next_attempt_at.lte.${new Date().toISOString()}`).order('created_at').limit(1).maybeSingle();
    const selectedShop=shopId??waiting?.shop_id;
    const result=selectedShop?await sb.from('cj_settings').select('*').eq('shop_id',selectedShop).eq('enabled',true).is('paused_reason',null).limit(1):await sb.rpc('cj_next_import_shop');
    if(result.error)throw new Error('CJ settings unavailable');const s=result.data?.[0];if(!s)return {idle:true};
    // Rotate fairly through enabled shops; each run processes just one candidate.
    await sb.from('cj_settings').update({ updated_at:new Date().toISOString() }).eq('shop_id',s.shop_id);
    try { await processImport(s,await getCjToken()); } catch(e) {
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