import {z} from 'zod';
import {cjRequest,getCjToken,withCjLease,CjError} from './cj-api.server';
import {cjPrice} from './cj';
import type {Database} from '@/integrations/supabase/types';
type Product=Database['public']['Tables']['products']['Row'];
export async function refreshSupplierProducts(shopId:string,products:Product[]){
 return withCjLease(async()=>{
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
 const {data:runtime}=await sb.from('cj_runtime').select('paused_reason,paused_until').eq('key','worker').single();
 if(runtime?.paused_reason)return {fixed:0,flags:[{path:'CJ',reason:runtime.paused_reason}]};
 const {data:settings}=await sb.from('cj_settings').select('*').eq('shop_id',shopId).maybeSingle();
 if(!settings||settings.usd_to_eur<=0)return {fixed:0,flags:[{path:'CJ',reason:'USD/EUR-koers ontbreekt; voorraad en prijzen niet gecontroleerd.'}]};
 let fixed=0;const flags:{path:string;reason:string}[]=[];
 try{
 const token=await getCjToken();
 for(const p of products.slice(0,2)){
  if(!p.cj_product_id||!p.cj_variant_id)continue;
  const rows=z.array(z.object({countryCode:z.string(),totalInventoryNum:z.number()})).parse(await cjRequest('product/stock/queryByVid?vid='+encodeURIComponent(p.cj_variant_id),token));
  const warehouse=rows.find(w=>w.countryCode===p.cj_origin);
  if(!warehouse){flags.push({path:p.slug,reason:'CJ-magazijn niet meer bevestigd; voorraad onbekend.'});continue;}
  if(warehouse.totalInventoryNum<=0){const r=await sb.from('products').update({active:false,cj_stock:0,quality_reason:'CJ: niet op voorraad',quality_checked_at:null}).eq('id',p.id).eq('shop_id',shopId);if(r.error)throw r.error;fixed++;continue;}
  const detail=z.object({variants:z.array(z.object({vid:z.string(),variantSellPrice:z.coerce.number()}))}).parse(await cjRequest('product/query?pid='+encodeURIComponent(p.cj_product_id),token));const variant=detail.variants.find(v=>v.vid===p.cj_variant_id);
  if(!variant||variant.variantSellPrice<=0){await sb.from('products').update({active:false,quality_reason:'Exacte CJ-variant ontbreekt',quality_checked_at:null}).eq('id',p.id);fixed++;continue;}
  const quotes=z.array(z.object({logisticName:z.string(),logisticPrice:z.number(),logisticAging:z.string(),totalPostageFee:z.number().optional(),taxesFee:z.number().optional(),clearanceOperationFee:z.number().optional()})).parse(await cjRequest('logistic/freightCalculate',token,{startCountryCode:warehouse.countryCode,endCountryCode:settings.destination_country,products:[{vid:p.cj_variant_id,quantity:1}]}));
  const quote=quotes.find(q=>q.logisticName===p.cj_logistic);if(!quote){flags.push({path:p.slug,reason:'Verzendprijs niet opnieuw bevestigd.'});continue;}
  const shipping=quote.totalPostageFee??quote.logisticPrice+(quote.taxesFee??0)+(quote.clearanceOperationFee??0);
  const price=cjPrice(variant.variantSellPrice,shipping,settings.usd_to_eur,settings.margin_multiplier);
  if(price!==p.price_cents){const r=await sb.from('products').update({price_cents:price,cj_cost_cents:Math.round(variant.variantSellPrice*settings.usd_to_eur*100),cj_shipping_cents:Math.round(shipping*settings.usd_to_eur*100),cj_stock:warehouse.totalInventoryNum,active:false,quality_checked_at:null,quality_reason:'CJ-prijs gewijzigd; nieuwe kwaliteitsgoedkeuring vereist'}).eq('id',p.id);if(r.error)throw r.error;fixed++;flags.push({path:p.slug,reason:'Prijs bijgewerkt; product blijft concept tot nieuwe kwaliteitsgoedkeuring.'});}
  else {const r=await sb.from('products').update({cj_stock:warehouse.totalInventoryNum}).eq('id',p.id);if(r.error)throw r.error;}
 }
 }catch(e){const reason=e instanceof CjError?`CJ-controle gestopt (${e.status}/${e.cjCode})`:'CJ-antwoord niet bevestigd; geen prijs verzonnen.';flags.push({path:'CJ',reason});if(e instanceof CjError&&[401,402,403,429].includes(e.status))await sb.from('cj_runtime').update({paused_reason:reason,paused_until:e.status===429?new Date(Date.now()+3600000).toISOString():null}).eq('key','worker');}
 return {fixed,flags};
 });
}
