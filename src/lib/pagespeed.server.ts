import { homepagePageSpeedUrl, pageSpeedScores } from './quality';

export async function runHomepagePageSpeed(shopId:string,slug:string) {
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const {data:claimed,error}=await sb.rpc('claim_homepage_pagespeed',{_shop:shopId});
  if(error)throw new Error('PageSpeed-controle kon niet worden gestart.');
  if(!claimed)return;
  try {
    const url=homepagePageSpeedUrl(slug,process.env['PAGESPEED_API_KEY']);
    let scores:ReturnType<typeof pageSpeedScores>=null;
    let message:string|null=null;
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
      const json:unknown=await response.json();
      scores=response.ok?pageSpeedScores(json):null;
      message=scores?null:response.status===429?'Google PageSpeed: dagelijks quotum bereikt.':response.ok?'Google heeft geen volledige scores teruggegeven.':`Google PageSpeed niet beschikbaar (HTTP ${response.status}).`;
    } catch { message='Google PageSpeed reageerde niet op tijd.'; }
    const {error:saveError}=await sb.from('shop_pagespeed').update({...(scores?{...scores,scored_at:new Date().toISOString()}:{}),last_error:message}).eq('shop_id',shopId);
    if(saveError)throw new Error('PageSpeed-resultaten konden niet worden opgeslagen.');
  } finally {
    await sb.from('pagespeed_lease').update({until_at:new Date().toISOString(),shop_id:null}).eq('singleton',true).eq('shop_id',shopId);
  }
}