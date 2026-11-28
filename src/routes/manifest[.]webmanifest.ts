import { createFileRoute } from '@tanstack/react-router';
import { appManifest } from '@/lib/pwa';
export const Route = createFileRoute('/manifest.webmanifest')({ server: { handlers: { GET: () => new Response(JSON.stringify(appManifest()), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'no-cache' } }) } } });