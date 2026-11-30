import {createFileRoute} from '@tanstack/react-router';
// Neutral cover shown when a single library image is missing or the CDN fails.
const placeholder=()=>new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#eeeae4"/><path d="M220 210h70c20 0 30 10 30 25v160c0-12-10-20-30-20h-70zM380 210h-70c-20 0-30 10-30 25v160c0-12 10-20 30-20h70z" fill="none" stroke="#a39e96" stroke-width="10" stroke-linejoin="round"/></svg>',{headers:{'content-type':'image/svg+xml','cache-control':'public, max-age=300','x-content-type-options':'nosniff'}});
export const Route=createFileRoute('/api/public/library-image/$id')({server:{handlers:{GET:async({params,request})=>{
 try{
 const {publicClient}=await import('@/lib/public.server');const {data}=await publicClient().from('library_products').select('image,images').eq('id',params.id).maybeSingle();
 const n=Number(new URL(request.url).searchParams.get('n')??0);const list=Array.isArray(data?.images)?data.images.filter((x):x is string=>typeof x==='string'):[];const src=(Number.isInteger(n)&&n>0?list[n]:data?.image)??null;
 if(!src) return placeholder();
 const url=new URL(src);if(url.protocol!=='https:'||url.hostname!=='cdn.shopify.com') return placeholder();
 // Workers reject redirect:'error'; 'manual' keeps the host allow-list without following redirects.
 const res=await fetch(url,{redirect:'manual'});const mime=res.headers.get('content-type')??'';if(!res.ok||!/^image\/(jpeg|png|webp|gif|avif)/.test(mime)) return placeholder();
 return new Response(res.body,{headers:{'content-type':mime,'cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}});
 }catch(e){console.error('library-image',params.id,e);return placeholder();}
}}}});
