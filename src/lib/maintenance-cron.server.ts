import {authenticateCronRequest} from '@/integrations/supabase/cron-auth';
import {z} from 'zod';
import {jobKind} from './maintenance';
import {runMaintenance} from './maintenance.server';
export function backgroundCompletion(request:Request){
 if('waitUntil' in request&&typeof request.waitUntil==='function'){const complete=request.waitUntil.bind(request);return (work:Promise<unknown>)=>complete(work);}
 return undefined;
}
export async function maintenanceCronResponse(request:Request){
 const denied=await authenticateCronRequest(request);if(denied)return denied;
 const parsed=z.object({kind:jobKind,shopId:z.string().uuid()}).safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:'Invalid request'},{status:400});
 const completion=backgroundCompletion(request);
 const work=(async()=>{
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const {data:root}=await sb.from('shop_batch_items').select('slot').eq('shop_id',parsed.data.shopId).maybeSingle();
  const {data:family}=root?await sb.from('shop_batch_items').select('shop_id').eq('slot',root.slot).eq('status','completed').order('due_at').limit(100):{data:null};
  const ids=family?.map(i=>i.shop_id).filter((id):id is string=>!!id)??[parsed.data.shopId];
  for(const id of ids){
   if(parsed.data.kind==='doctor'&&id!==parsed.data.shopId){const {runQualityCheck}=await import('./quality.server');await runQualityCheck(id);}
   await runMaintenance(parsed.data.kind,id);
  }
 })();
 if(completion){completion(work);return Response.json({accepted:true},{status:202});}await work;return Response.json({completed:true});
}
