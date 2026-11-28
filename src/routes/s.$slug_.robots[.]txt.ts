import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { shopBase } from '@/lib/shop-identity';
export const Route=createFileRoute('/s/$slug_/robots.txt')({server:{handlers:{GET:async({params})=>{
 const {data:s}=await publicClient().from('shops').select('slug,verified_domain').eq('slug',params.slug).maybeSingle();
 if(!s)return new Response('Not found',{status:404});
 return new Response(`User-agent: *\nAllow: /s/${s.slug}/\nSitemap: ${shopBase(s)}/sitemap.xml\n`,{headers:{'content-type':'text/plain'}});
}}}});
