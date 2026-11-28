import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { PLATFORM_ORIGIN,shopBase } from '@/lib/shop-identity';
export const Route=createFileRoute('/robots.txt')({server:{handlers:{GET:async({request})=>{
 const hostname=new URL(request.url).hostname;const{data:s}=await publicClient().from('shops').select('slug,verified_domain').eq('verified_domain',hostname).maybeSingle();
 const rules=s?`User-agent: *\nAllow: /s/${s.slug}/\nSitemap: ${shopBase(s)}/sitemap.xml\n`:`User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /beheer/\nDisallow: /admin\nDisallow: /nieuw\nSitemap: ${PLATFORM_ORIGIN}/sitemap.xml\n`;
 return new Response(rules,{headers:{'content-type':'text/plain'}});
}}}});
