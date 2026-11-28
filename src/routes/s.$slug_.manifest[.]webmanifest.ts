import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { appManifest } from '@/lib/pwa';
export const Route = createFileRoute('/s/$slug_/manifest.webmanifest')({ server: { handlers: { GET: async ({ params }) => {
  const { data: shop } = await publicClient().from('shops').select('name,slug,primary_color').eq('slug', params.slug).maybeSingle();
  return shop ? new Response(JSON.stringify(appManifest(shop)), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'no-cache' } }) : new Response('Not found', { status: 404 });
} } } });