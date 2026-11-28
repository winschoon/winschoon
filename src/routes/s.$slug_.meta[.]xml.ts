import { createFileRoute } from '@tanstack/react-router';
import { publicClient } from '@/lib/public.server';
import { shopBase } from '@/lib/shop-identity';
const xml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]??c));
// Meta (Facebook/Instagram) catalog feed for this shop only.
export const Route=createFileRoute('/s/$slug_/meta.xml')({server:{handlers:{GET:async({params})=>{
 const sb=publicClient();const {data:s}=await sb.from('shops').select('id,slug,name,verified_domain').eq('slug',params.slug).maybeSingle();if(!s)return new Response('Not found',{status:404});
 const products=[];for(let start=0;;start+=500){const {data,error}=await sb.from('products').select('id,name,slug,description,price_cents,image_url,category').eq('shop_id',s.id).eq('active',true).eq('is_affiliate',false).order('id').range(start,start+499);if(error)return new Response('Feed unavailable',{status:503});products.push(...(data??[]));if((data?.length??0)<500)break;}
 const base=shopBase(s);const origin=new URL(base).origin;
 const items=products.filter(p=>p.image_url).map(p=>`<item><g:id>${p.id}</g:id><g:title>${xml(p.name.slice(0,150))}</g:title><g:description>${xml((p.description??p.name).slice(0,5000))}</g:description><g:link>${xml(`${base}/p/${p.slug}`)}</g:link><g:image_link>${xml(new URL(p.image_url??'',origin).href)}</g:image_link><g:brand>${xml(s.name)}</g:brand><g:price>${(p.price_cents/100).toFixed(2)} EUR</g:price><g:availability>in stock</g:availability><g:condition>new</g:condition>${p.category?`<g:product_type>${xml(p.category)}</g:product_type>`:''}</item>`).join('');
 return new Response(`<?xml version="1.0"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${xml(s.name)}</title><link>${xml(base)}</link><description>${xml(s.name)} catalogus</description>${items}</channel></rss>`,{headers:{'content-type':'application/xml','cache-control':'public, max-age=3600'}});
}}}});
