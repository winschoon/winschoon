import {GatewayError} from '@lovable.dev/ai-gateway';
import {socialProductScore,nextSocialSlot} from './cj-social';
import {writeCaption} from './growth.server';
import {withCjLease} from './cj-api.server';
export async function processCjSocial(){
 return withCjLease(async()=>{
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const {data:runtime}=await sb.from('cj_runtime').select('paused_reason').eq('key','worker').single();if(runtime?.paused_reason)return {paused:true};
  const finalized=await sb.rpc('cj_finalize_batches');if(finalized.error)throw new Error('Social finalization failed');
  await sb.from('cj_social_jobs').update({status:'error',reason:'Onderbroken AI-opdracht; niet automatisch opnieuw geprobeerd',updated_at:new Date().toISOString()}).eq('status','generating').lt('updated_at',new Date(Date.now()-900000).toISOString());
  const {data:enabledApps}=await sb.from('shop_apps').select('shop_id').eq('app_key','social').eq('enabled',true).limit(1000);if(!enabledApps?.length)return {disabled:true};
  const {data:jobs}=await sb.from('cj_social_jobs').select('*').eq('status','queued').in('shop_id',enabledApps.map(a=>a.shop_id)).order('created_at').limit(1);const job=jobs?.[0];if(!job)return {idle:true};
  const {data:app}=await sb.from('shop_apps').select('enabled,settings').eq('shop_id',job.shop_id).eq('app_key','social').maybeSingle();
  if(!app?.enabled)return {disabled:true};
  const claim=await sb.from('cj_social_jobs').update({status:'generating',updated_at:new Date().toISOString()}).eq('id',job.id).eq('status','queued').select('id').maybeSingle();if(!claim.data)return {busy:true};
  try{
   const {data:imports}=await sb.from('cj_imports').select('product_id').eq('shop_id',job.shop_id).eq('import_day',job.import_day).not('product_id','is',null);
   const ids=(imports??[]).flatMap(i=>i.product_id?[i.product_id]:[]);
   const {data:products}=await sb.from('products').select('id,name,description,price_cents,cj_cost_cents,cj_shipping_cents,cj_stock,delivery_days').in('id',ids).eq('active',true).is('quality_reason',null).not('quality_checked_at','is',null).not('cj_verified_at','is',null);
   const best=products?.sort((a,b)=>socialProductScore(b)-socialProductScore(a)||a.id.localeCompare(b.id))[0];if(!best)throw new Error('No approved new product');
   const {data:shop}=await sb.from('shops').select('name,niche,language').eq('id',job.shop_id).single();if(!shop)throw new Error('No shop');
   const slot=nextSocialSlot(job.import_day);
   const {data:existing}=await sb.from('social_posts').select('id,status,source_import_day').eq('shop_id',job.shop_id).eq('post_date',slot.day).maybeSingle();
   if(existing?.source_import_day===job.import_day){await sb.from('cj_social_jobs').update({status:'ready',post_id:existing.id,updated_at:new Date().toISOString()}).eq('id',job.id);return {ready:true};}
   if(existing?.status==='gepubliceerd')throw new Error('Scheduled slot already published');
   const caption=await writeCaption({shop:shop.name,niche:shop.niche,language:shop.language,product:best.name,description:best.description,price:`€ ${(best.price_cents/100).toFixed(2)}`});
   const settings=app.settings&&typeof app.settings==='object'&&!Array.isArray(app.settings)?app.settings:{};
   const row={shop_id:job.shop_id,product_id:best.id,caption:caption.caption,hashtags:caption.hashtags,post_date:slot.day,scheduled_at:slot.scheduledAt,source_import_day:job.import_day,media_kinds:['photo','video'],status:settings['mode']==='auto'?'goedgekeurd':'concept',photo_path:null,video_path:null};
   const saved=existing?await sb.from('social_posts').update(row).eq('id',existing.id).select('id').single():await sb.from('social_posts').insert(row).select('id').single();if(saved.error)throw new Error('Post save failed');
   await sb.from('cj_social_jobs').update({status:'ready',post_id:saved.data.id,updated_at:new Date().toISOString()}).eq('id',job.id);
   return {ready:true};
  }catch(e){const reason=e instanceof GatewayError?`AI gestopt (${e.httpStatus??0}, ${e.code})`:'Sociale post niet gemaakt; controleer de import en planner';await sb.from('cj_social_jobs').update({status:'error',reason,updated_at:new Date().toISOString()}).eq('id',job.id);await sb.from('cj_runs').insert({shop_id:job.shop_id,kind:'social',status:'error',errors:1,reason,finished_at:new Date().toISOString()});if(e instanceof GatewayError)await sb.from('cj_runtime').update({paused_reason:reason}).eq('key','worker');return {error:true};}
 });
}