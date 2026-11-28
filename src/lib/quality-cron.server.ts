import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { z } from 'zod';
export async function qualityCronResponse(request:Request,waitUntil?:(work:Promise<unknown>)=>void) {
  const denied=await authenticateCronRequest(request);if(denied)return denied;
  const parsed=z.object({kind:z.literal('daily'),shopId:z.string().uuid()}).safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return Response.json({error:'Invalid request'},{status:400});
  const {runQualityCheck}=await import('./quality.server');
  const work=runQualityCheck(parsed.data.shopId);
  if(waitUntil){waitUntil(work);return Response.json({accepted:true},{status:202});}
  return Response.json(await work);
}
