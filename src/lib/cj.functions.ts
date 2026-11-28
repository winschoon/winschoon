import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {cjSettingsSchema} from './cj';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/integrations/supabase/types';
async function assertOwner(sb:SupabaseClient<Database>,user:string,shopId:string){const {data:s}=await sb.from('shops').select('owner_id').eq('id',shopId).single();const {data:a}=await sb.rpc('has_role',{_user_id:user,_role:'admin'});if(!s||(s.owner_id!==user&&!a))throw new Error('Geen toegang');}
export const getCjShop=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  await assertOwner(context.supabase,context.userId,data.shopId);
  const [settings,runs,imports,fulfillments]=await Promise.all([context.supabase.from('cj_settings').select('*').eq('shop_id',data.shopId).maybeSingle(),context.supabase.from('cj_runs').select('*').eq('shop_id',data.shopId).order('created_at',{ascending:false}).limit(20),context.supabase.from('cj_imports').select('*').eq('shop_id',data.shopId).order('created_at',{ascending:false}).limit(30),context.supabase.from('cj_fulfillments').select('*').eq('shop_id',data.shopId).order('updated_at',{ascending:false}).limit(30)]);
  if(settings.error||runs.error||imports.error||fulfillments.error)throw new Error('CJ laden mislukt');
  return {settings:settings.data,runs:runs.data??[],imports:imports.data??[],fulfillments:fulfillments.data??[]};
});
export const saveCjSettings=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>cjSettingsSchema.parse(d)).handler(async({context,data})=>{
  await assertOwner(context.supabase,context.userId,data.shopId);const {shopId,...settings}=data;const result=await context.supabase.from('cj_settings').upsert({...settings,shop_id:shopId,updated_at:new Date().toISOString()});if(result.error)throw new Error('CJ opslaan mislukt');return {ok:true};
});
export const runCjNow=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{await assertOwner(context.supabase,context.userId,data.shopId);const {runCjImport}=await import('./cj-worker.server');return runCjImport(data.shopId);});
export const getCjAdmin=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const [{data:runs},{data:runtime},{data:account}]=await Promise.all([context.supabase.from('cj_runs').select('*,shop:shops(name)').order('created_at',{ascending:false}).limit(100),sb.from('cj_runtime').select('paused_reason').eq('key','worker').single(),sb.from('cj_runtime').select('expires_at').eq('key','account').single()]);
  return {runs:runs??[],paused:runtime?.paused_reason??null,connected:!!account?.expires_at,keySet:!!process.env['CJ_API_KEY']};
});
export const connectCj=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');
  const {withCjLease,getCjToken}=await import('./cj-api.server');return withCjLease(async()=>{try{await getCjToken();return {ok:true};}catch{return {ok:false};}});
});
export const resumeCj=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin)throw new Error('Geen toegang');const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const {data:runtime}=await sb.from('cj_runtime').select('paused_until').eq('key','worker').single();if(runtime?.paused_until&&Date.parse(runtime.paused_until)>Date.now())throw new Error('Wacht tot de CJ-limiet is hersteld');await sb.from('cj_runtime').update({paused_reason:null,paused_until:null}).eq('key','worker');await sb.from('cj_settings').update({paused_reason:null}).not('paused_reason','is',null);return {ok:true};});