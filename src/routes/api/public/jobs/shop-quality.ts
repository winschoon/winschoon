import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/jobs/shop-quality')({server:{handlers:{POST:async({request})=>{const {qualityCronResponse}=await import('@/lib/quality-cron.server');return qualityCronResponse(request);}}}});
