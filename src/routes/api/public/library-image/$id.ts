import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/library-image/$id')({server:{handlers:{GET:async({params})=>{
 const {publicClient}=await import('@/lib/public.server');const {data}=await publicClient().from('library_products').select('image').eq('id',params.id).maybeSingle();
 if(!data?.image) return new Response('Not found',{status:404});
 const url=new URL(data.image);if(url.protocol!=='https:'||url.hostname!=='cdn.shopify.com') return new Response('Not found',{status:404});
 const res=await fetch(url,{redirect:'error'});const mime=res.headers.get('content-type')??'';if(!res.ok||!/^image\/(jpeg|png|webp|gif|avif)/.test(mime)) return new Response('Image unavailable',{status:502});
 return new Response(res.body,{headers:{'content-type':mime,'cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}});
}}}});
