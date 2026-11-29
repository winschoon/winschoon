import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { notFound } from '@tanstack/react-router';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { publicClient } from './public.server';
import { isReadUrl } from './library';
export const getLibrary = createServerFn({method:'GET'}).handler(async()=>{
 const sb=publicClient();const products=[];
 for(let start=0;;start+=1000){const {data,error}=await sb.from('library_products').select('*').order('title').range(start,start+999);if(error) throw new Error('Bibliotheek laden mislukt');products.push(...data);if(data.length<1000) break;}
 return products;
});
export const getLibraryProduct=createServerFn({method:'GET'}).inputValidator(d=>z.object({handle:z.string().max(250)}).parse(d)).handler(async({data})=>{
 const {data:product}=await publicClient().from('library_products').select('*').eq('handle',data.handle).maybeSingle();if(!product) throw notFound();return product;
});
export const syncLibrary=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin) throw new Error('Alleen de platformbeheerder kan synchroniseren.');
 const {syncLibraryCatalogue}=await import('./library.server');return syncLibraryCatalogue();
});
const readUrl=z.string().trim().max(500).refine(v=>v===''||isReadUrl(v),'Alleen https://www.winschoon.com/pages/gratis-lezen-…-links');
export const saveLibraryReading=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({id:z.string().uuid(),nl:readUrl,en:readUrl,ps:readUrl}).parse(d)).handler(async({context,data})=>{
 const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!admin) throw new Error('Geen toegang');const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {error}=await supabaseAdmin.from('library_products').update({read_url_nl:data.nl||null,read_url_en:data.en||null,read_url_ps:data.ps||null}).eq('id',data.id);if(error) throw new Error('Opslaan mislukt');return {ok:true};
});
export const getRelated=createServerFn({method:'GET'}).inputValidator(d=>z.object({shopId:z.string().uuid(),category:z.string().nullable()}).parse(d)).handler(async({data})=>{
 const sb=publicClient();const cols='id, shop_id, name, slug, description, price_cents, image_url, category, is_digital, is_affiliate, affiliate_url, cj_origin, shop:shops!inner(slug,name,primary_color)';
 const base=()=>sb.from('products').select(cols).eq('active',true).neq('shop_id',data.shopId);
 const {data:match}=data.category ? await base().eq('category',data.category).limit(8) : {data:[]};
 const {data:fallback}=await base().limit(24);
 const seen=new Set<string>();return [...(match??[]),...(fallback??[])].filter(p=>{if(seen.has(p.id)) return false;seen.add(p.id);return true;}).slice(0,8);
});
export const findLibraryReadings=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const [{data:admin},{data:{user}}]=await Promise.all([context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'}),context.supabase.auth.getUser()]);
 if(!admin||user?.email?.toLowerCase()!=='shop@winschoon.com'||!user.email_confirmed_at)throw new Error('Geen toegang');
 const {syncLibraryReadings}=await import('./library-reading.server');return syncLibraryReadings();
});
export const getLibraryAudio=createServerFn({method:'GET'}).inputValidator(d=>z.object({id:z.string().uuid()}).parse(d)).handler(async({data})=>{
 const {readCachedLibraryAudio}=await import('./library-audio.server');return readCachedLibraryAudio(data.id);
});
export const refreshLibraryAudio=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const [{data:admin},{data:{user}}]=await Promise.all([context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'}),context.supabase.auth.getUser()]);
 if(!admin||user?.email?.toLowerCase()!=='shop@winschoon.com'||!user.email_confirmed_at)throw new Error('Geen toegang');
 const {syncLibraryAudio}=await import('./library-audio.server');return syncLibraryAudio();
});
