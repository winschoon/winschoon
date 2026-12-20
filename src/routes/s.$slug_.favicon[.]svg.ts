import { sameSiteUrl } from '@/lib/shop-identity';
import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { logoPack } from '@/lib/logo';
export const Route=createFileRoute('/s/$slug_/favicon.svg')({server:{handlers:{GET:async({params})=>{
 const {data:s}=await publicClient().from('shops').select('name,logo_svg,logo_url,logo_variants,primary_color').eq('slug',params.slug).maybeSingle();
 if(!s)return new Response('Not found',{status:404});
 const pack=logoPack(s.logo_variants);
 if(pack){
   if(pack.markLight.startsWith('data:image/svg+xml;charset=utf-8,'))return new Response(decodeURIComponent(pack.markLight.split(',').slice(1).join(',')),{headers:{'content-type':'image/svg+xml','cache-control':'public,max-age=300','content-security-policy':"default-src 'none'; sandbox"}});
   const mark=sameSiteUrl(pack.markLight);if(mark)return Response.redirect(mark,302);
 }
 const logo=pack?null:sameSiteUrl(s.logo_url);if(logo)return Response.redirect(logo,302);
 const name=s.name.slice(0,1).replace(/[<>&"']/g,'');
 const color=/^#[a-f0-9]{6}$/i.test(s.primary_color)?s.primary_color:'#334444';
 const svg=s.logo_svg||`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${color}"/><text x="32" y="45" text-anchor="middle" fill="white" font-size="40" font-family="sans-serif">${name}</text></svg>`;
 return new Response(svg,{headers:{'content-type':'image/svg+xml','cache-control':'public,max-age=3600','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox"}});
}}}});
