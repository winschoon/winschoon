import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/jobs/cj-autopilot')({server:{handlers:{POST:async({request})=>{
  const {cjCronResponse}=await import('@/lib/cj-cron.server');return cjCronResponse(request);
}}}});