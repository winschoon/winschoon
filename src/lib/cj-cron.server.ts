import {authenticateCronRequest} from '@/integrations/supabase/cron-auth';
import {z} from 'zod';
export async function cjCronResponse(request:Request,waitUntil?:(promise:Promise<unknown>)=>void){
  const denied=await authenticateCronRequest(request);if(denied)return denied;
  const body=z.object({kind:z.literal('daily')}).safeParse(await request.json().catch(()=>null));if(!body.success)return Response.json({error:'Invalid request'},{status:400});
  const work=async()=>{const {refreshCjExchangeRate}=await import('./cj-exchange.server');await refreshCjExchangeRate();const {runCjImport}=await import('./cj-worker.server');const {processCjOrders}=await import('./cj-orders.server');const {processCjSocial}=await import('./cj-social.server');await processCjOrders();await processCjSocial();await runCjImport();};
  if(waitUntil){waitUntil(work().catch(async()=>{const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');await sb.from('cj_runs').insert({kind:'worker',status:'error',errors:1,reason:'Achtergrondcontrole mislukt',finished_at:new Date().toISOString()});}));return Response.json({accepted:true},{status:202});}
  await work();return Response.json({ok:true});
}