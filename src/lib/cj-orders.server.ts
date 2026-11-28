import { z } from 'zod';
import { cjAddressSchema, verifiedForCj } from './cj';
import { cjRequest, getCjToken, withCjLease } from './cj-api.server';
const itemsSchema = z.array(z.object({ product_id:z.string().uuid(),qty:z.number().int().min(1).max(100) })).max(100);
export async function processCjOrders() {
  return withCjLease(async () => {
    const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
    const { data: runtime } = await sb.from('cj_runtime').select('paused_reason').eq('key','worker').single(); if (runtime?.paused_reason) return { paused:true };
    const { data: jobs } = await sb.from('cj_fulfillments').select('*').in('status',['queued','created']).order('updated_at').limit(1); const job=jobs?.[0]; if (!job) return { idle:true };
    const { data: run } = await sb.from('cj_runs').insert({shop_id:job.shop_id,kind:'fulfillment'}).select('id').single();
    let reason: string | null=null; let failed=false;
    try {
      const { data: order } = await sb.from('orders').select('*').eq('id',job.order_id).single(); if (!order || !verifiedForCj(order)) throw new Error('Payment not verified');
      const token=await getCjToken();
      if (job.cj_order_id) {
        const detail=z.object({trackNumber:z.string().nullable().optional()}).parse(await cjRequest('shopping/order/getOrderDetail?orderId='+encodeURIComponent(job.cj_order_id),token));
        await sb.from('cj_fulfillments').update({status:detail.trackNumber?'shipped':'created',tracking_number:detail.trackNumber??null,updated_at:new Date().toISOString(),reason:detail.trackNumber?'Tracking beschikbaar; e-mail wacht op geverifieerd afzenderdomein':null}).eq('order_id',job.order_id);
        return {trackingUpdated:!!detail.trackNumber};
      }
      const address=cjAddressSchema.safeParse(order.delivery_details); if (!address.success) {reason='Volledig afleveradres ontbreekt';await sb.from('cj_fulfillments').update({status:'blocked',reason,updated_at:new Date().toISOString()}).eq('order_id',job.order_id);return {blocked:true};}
      const items=itemsSchema.parse(order.items);
      const {data:products}=await sb.from('products').select('id,cj_vid,cj_origin,cj_shipping_cents').eq('shop_id',order.shop_id).in('id',items.map(i=>i.product_id));
      const lines=items.flatMap(i=>{const p=products?.find(p=>p.id===i.product_id);return p?.cj_vid?[{vid:p.cj_vid,quantity:i.qty,storeLineItemId:p.id}]:[];});if(!lines.length)throw new Error('No CJ items');
      const origins=new Set((products??[]).filter(p=>p.cj_vid).map(p=>p.cj_origin)); const origin=[...origins][0]; if(origins.size!==1||!origin)throw new Error('Split warehouses need manual review');
      const quotes=z.array(z.object({logisticName:z.string(),logisticPrice:z.number()})).parse(await cjRequest('logistic/freightCalculate',token,{startCountryCode:origin,endCountryCode:address.data.countryCode,zip:address.data.zip,products:lines.map(l=>({vid:l.vid,quantity:l.quantity}))}));const quote=quotes.sort((a,b)=>a.logisticPrice-b.logisticPrice)[0];if(!quote)throw new Error('No shipping quote');
      // Durable attempt is marked before sending. An ambiguous response is NEVER automatically replayed.
      const claimed=await sb.from('cj_fulfillments').update({status:'submitting',attempted_at:new Date().toISOString()}).eq('order_id',job.order_id).eq('status','queued').select('order_id').maybeSingle();if(!claimed.data)throw new Error('Already attempted');
      const a=address.data;
      const created=z.object({orderId:z.string()}).parse(await cjRequest('shopping/order/createOrderV2',token,{orderNumber:'winschoon-'+order.id,shippingZip:a.zip,shippingCountry:a.country,shippingCountryCode:a.countryCode,shippingProvince:a.province,shippingCity:a.city,shippingPhone:a.phone,shippingCustomerName:order.customer_name,shippingAddress:a.street,houseNumber:a.houseNumber,email:order.customer_email,logisticName:quote.logisticName,fromCountryCode:origin,platform:'Api',payType:3,orderFlow:1,products:lines}));
      const saved=await sb.from('cj_fulfillments').update({status:'created',cj_order_id:created.orderId,reason:'Aangemaakt bij CJ; betaal de leverancier in CJ om verzending te starten',updated_at:new Date().toISOString()}).eq('order_id',job.order_id);if(saved.error)throw new Error('Result save failed');
      return {created:true};
    }catch{failed=true;reason='CJ-verwerking gestopt. Controleer de bestelling in CJ vóór een nieuwe poging.';await sb.from('cj_fulfillments').update({status:job.cj_order_id?'created':'blocked',reason,updated_at:new Date().toISOString()}).eq('order_id',job.order_id);return {blocked:true};}
    finally{if(run)await sb.from('cj_runs').update({status:failed?'error':'completed',errors:failed?1:0,reason,finished_at:new Date().toISOString()}).eq('id',run.id);}
  });
}