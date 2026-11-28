import { createFileRoute } from '@tanstack/react-router';
import { brandLogos } from '@/lib/brand-assets';
export const Route = createFileRoute('/app-icon.png')({ server: { handlers: { GET: async ({ request }) => {
  const response = await fetch(new URL(brandLogos.winschoon.png, request.url));
  return response.ok ? new Response(response.body, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } }) : new Response('Icon unavailable', { status: 503 });
} } } });