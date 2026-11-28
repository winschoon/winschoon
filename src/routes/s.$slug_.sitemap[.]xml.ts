import { createFileRoute } from '@tanstack/react-router';
import { shopBase } from '@/lib/shop-identity';
import { publicClient } from '@/lib/public.server';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const Route=createFileRoute('/s/$slug_/sitemap.xml')({server:{handlers:{GET:async({params})=>{
 const sb=publicClient();const{data:shop}=await sb.from('shops').select('id,slug,verified_domain').eq('slug',params.slug).maybeSingle();if(!shop)return new Response('Not found',{status:404});
 const products=[];for(let start=0;;start+=500){const{data,error}=await sb.from('products').select('slug').eq('shop_id',shop.id).order('id').range(start,start+499);if(error)return new Response('Sitemap unavailable',{status:503});products.push(...(data??[]));if((data?.length??0)<500)break;}
 const pages=[];for(let start=0;;start+=500){const{data,error}=await sb.from('pages').select('slug').eq('shop_id',shop.id).order('id').range(start,start+499);if(error)return new Response('Sitemap unavailable',{status:503});pages.push(...(data??[]));if((data?.length??0)<500)break;}
 const library=[];for(let start=0;;start+=500){const{data,error}=await sb.from('library_products').select('handle').order('id').range(start,start+499);if(error)return new Response('Sitemap unavailable',{status:503});library.push(...(data??[]));if((data?.length??0)<500)break;}
 const base=shopBase(shop);const urls=[base,...products.map(p=>`${base}/p/${p.slug}`),...pages.map(p=>`${base}/pagina/${p.slug}`),...library.flatMap(p=>[`${base}/bibliotheek/${p.handle}`,`${base}/bibliotheek/${p.handle}/lezen`])];
 return new Response(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(l=>`<url><loc>${esc(l)}</loc></url>`).join('')}</urlset>`,{headers:{'content-type':'application/xml','cache-control':'public,max-age=3600'}});
}}}});
