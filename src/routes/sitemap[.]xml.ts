import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { PLATFORM_ORIGIN,shopBase } from '@/lib/shop-identity';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const Route=createFileRoute('/sitemap.xml')({server:{handlers:{GET:async({request})=>{
 const sb=publicClient(); const hostname=new URL(request.url).hostname;
 const {data:domain}=await sb.from('shops').select('slug,verified_domain').eq('verified_domain',hostname).maybeSingle();
 if(domain)return Response.redirect(`${shopBase(domain)}/sitemap.xml`,302);
 const shops=[];for(let start=0;;start+=500){const{data,error}=await sb.from('shops').select('slug,verified_domain').order('id').range(start,start+499);if(error)return new Response('Sitemap unavailable',{status:503});shops.push(...(data??[]));if((data?.length??0)<500)break;}
 const urls=['/','/cadeauzoeker','/markt','/contact','/hulp','/hulp/sjablonen','/zoeken'].map(p=>`<url><loc>${PLATFORM_ORIGIN}${p}</loc></url>`).join('');
 const pages=`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
 const maps=shops.map(s=>`<sitemap><loc>${esc(shopBase(s))}/sitemap.xml</loc></sitemap>`).join('');
 const index=`<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${PLATFORM_ORIGIN}/sitemap.xml?pages=1</loc></sitemap>${maps}</sitemapindex>`;
 return new Response(new URL(request.url).searchParams.has('pages')?pages:index,{headers:{'content-type':'application/xml','cache-control':'public,max-age=3600'}});
}}}});
