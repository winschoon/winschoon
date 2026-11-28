import {shopAccess} from './shop-access';
import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {cjSettingsSchema} from './cj';
export const getCjShop=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  await shopAccess(context.supabase,data.shopId,'owner');
  const [settings,runs,imports,fulfillments]=await Promise.all([context.supabase.from('cj_settings').select('*').eq('shop_id',data.shopId).maybeSingle(),context.supabase.from('cj_runs').select('*').eq('shop_id',data.shopId).order('created_at',{ascending:false}).limit(20),context.supabase.from('cj_imports').select('*').eq('shop_id',data.shopId).order('created_at',{ascending:false}).limit(30),context.supabase.from('cj_fulfillments').select('*').eq('shop_id',data.shopId).order('updated_at',{ascending:false}).limit(30)]);
  if(settings.error||runs.error||imports.error||fulfillments.error)throw new Error('CJ laden mislukt');
  return {settings:settings.data,runs:runs.data??[],imports:imports.data??[],fulfillments:fulfillments.data??[]};
});
export const saveCjSettings=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>cjSettingsSchema.parse(d)).handler(async({context,data})=>{
  await shopAccess(context.supabase,data.shopId,'owner');const {shopId,...settings}=data;const result=await context.supabase.from('cj_settings').upsert({...settings,shop_id:shopId,updated_at:new Date().toISOString()});if(result.error)throw new Error('CJ opslaan mislukt');return {ok:true};
});
export const runCjNow=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{await shopAccess(context.supabase,data.shopId,'owner');const {runCjImport}=await import('./cj-worker.server');return runCjImport(data.shopId);});
export const getCjAdmin=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const [{data:runs},{data:runtime},{data:account},{data:rate},{data:shops},{data:retry}]=await Promise.all([context.supabase.from('cj_runs').select('*,shop:shops(name)').order('created_at',{ascending:false}).limit(300),sb.from('cj_runtime').select('paused_reason').eq('key','worker').single(),sb.from('cj_runtime').select('expires_at').eq('key','account').single(),sb.from('cj_exchange_rates').select('*').eq('pair','USD/EUR').maybeSingle(),context.supabase.from('shops').select('id,name').eq('is_demo',true).order('name'),sb.from('cj_request_state').select('retry_at').eq('key','account').single()]);
  const {amsterdamDay}=await import('./cj');
  const today=(runs??[]).filter(r=>r.kind==='import'&&amsterdamDay(new Date(r.created_at))===amsterdamDay());
  const summary=(shops??[]).map(shop=>{const items=today.filter(r=>r.shop_id===shop.id);return {...shop,imported:items.reduce((n,r)=>n+r.imported,0),published:items.reduce((n,r)=>n+r.published,0),rejected:items.reduce((n,r)=>n+r.rejected,0),reasons:[...new Set(items.map(r=>r.reason).filter((r):r is string=>!!r))],pending:items.some(r=>['retry','running'].includes(r.status))};});
  return {runs:runs??[],summary,rate:rate??null,retryAt:retry?.retry_at??null,paused:runtime?.paused_reason??null,connected:!!account?.expires_at,keySet:!!process.env['CJ_API_KEY']};
});
export const runAllCjNow=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const {refreshCjExchangeRate}=await import('./cj-exchange.server');await refreshCjExchangeRate();
  const {data:shops,error}=await context.supabase.from('shops').select('id').eq('owner_id',context.userId).eq('is_demo',true).limit(11);
  if(error||shops?.length!==10)throw new Error('Precies tien oorspronkelijke winkels vereist');
  const enabled=await sb.from('cj_settings').update({enabled:true,paused_reason:null}).in('shop_id',shops.map(s=>s.id));if(enabled.error)throw new Error('CJ activeren mislukt');
  const {runCjImport}=await import('./cj-worker.server');
  for(const shop of shops){
    const {data:pending}=await sb.from('cj_runs').select('id').eq('shop_id',shop.id).eq('kind','import').in('status',['retry','running']).limit(1).maybeSingle();
    if(!pending){const queued=await sb.from('cj_runs').insert({shop_id:shop.id,status:'retry',reason:'Eenmalige import ingepland'});if(queued.error)throw new Error('Import inplannen mislukt');}
  }
  for(const shop of shops)await runCjImport(shop.id);
  return {queued:10};
});
export const connectCj=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');
  const {withCjLease,getCjToken}=await import('./cj-api.server');return withCjLease(async()=>{try{await getCjToken();return {ok:true};}catch{return {ok:false};}});
});
export const resumeCj=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const {data:runtime}=await sb.from('cj_runtime').select('paused_until').eq('key','worker').single();if(runtime?.paused_until&&Date.parse(runtime.paused_until)>Date.now())throw new Error('Wacht tot de CJ-limiet is hersteld');await sb.from('cj_runtime').update({paused_reason:null,paused_until:null}).eq('key','worker');await sb.from('cj_settings').update({paused_reason:null}).not('paused_reason','is',null);return {ok:true};});