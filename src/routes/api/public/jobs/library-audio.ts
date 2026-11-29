import {createFileRoute} from '@tanstack/react-router';
import {authenticateCronRequest} from '@/integrations/supabase/cron-auth';
import {z} from 'zod';
export const Route=createFileRoute('/api/public/jobs/library-audio')({server:{handlers:{POST:async({request})=>{
 const denied=await authenticateCronRequest(request);if(denied)return denied;
 const body=z.object({kind:z.literal('daily')}).strict().safeParse(await request.json().catch(()=>null));if(!body.success)return Response.json({error:'Invalid request'},{status:400});
 const {backgroundCompletion}=await import('@/lib/maintenance-cron.server');
 const {syncLibraryAudio}=await import('@/lib/library-audio.server');
 const complete=backgroundCompletion(request);const work=syncLibraryAudio();
 if(complete){complete(work);return Response.json({accepted:true},{status:202});}
 return Response.json(await work);
}}}});