import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { logoPack } from '@/lib/logo';
export const Route = createFileRoute('/s/$slug_/app-icon.png')({ server: { handlers: { GET: async ({ params, request }) => {
  const { data: shop } = await publicClient().from('shops').select('logo_variants').eq('slug', params.slug).maybeSingle();
  const png = logoPack(shop?.logo_variants)?.png;
  if (!png) return new Response('Icon unavailable', { status: 404 });
  const response = await fetch(new URL(png, request.url));
  return response.ok ? new Response(response.body, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=3600' } }) : new Response('Icon unavailable', { status: 503 });
} } } });