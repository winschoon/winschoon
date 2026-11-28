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
 const completion=backgroundCompletion(request);const work=runMaintenance(parsed.data.kind,parsed.data.shopId);
 if(completion){completion(work);return Response.json({accepted:true},{status:202});}await work;return Response.json({completed:true});
}
