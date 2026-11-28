import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/jobs/shop-doctor')({server:{handlers:{POST:async({request})=>{const {maintenanceCronResponse}=await import('@/lib/maintenance-cron.server');return maintenanceCronResponse(request);}}}});
