import { SITE_URL } from '@/lib/shop-identity';
import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { logoPack } from '@/lib/logo';
export const Route = createFileRoute('/s/$slug_/logo.png')({ server: { handlers: { GET: async ({ params }) => {
  const { data } = await publicClient().from('shops').select('logo_variants,logo_url').eq('slug', params.slug).maybeSingle();
  if (!data) return new Response('Not found', { status: 404 });
  const pack = logoPack(data.logo_variants);
  const url = pack?.png ?? data.logo_url;
  return url ? Response.redirect(new URL(url, SITE_URL), 302) : new Response('Logo unavailable', { status: 404 });
} } } });