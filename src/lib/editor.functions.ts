import {createServerFn} from '@tanstack/react-start';
import {z} from 'zod';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {slugify} from './format';
export const canEditShop=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
 const {data:shop}=await context.supabase.from('shops').select('owner_id').eq('id',data.shopId).maybeSingle();const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});return !!shop&&(shop.owner_id===context.userId||!!admin);
});
export const editInlineProduct=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({id:z.string().uuid(),shopId:z.string().uuid(),name:z.string().trim().min(1).max(200),description:z.string().max(2000),price_cents:z.number().int().min(0),category:z.string().max(60)}).parse(d)).handler(async({context,data})=>{
 const {id,shopId,...patch}=data;const {data:rows,error}=await context.supabase.from('products').update(patch).eq('id',id).eq('shop_id',shopId).select('id');if(error||!rows?.length) throw new Error('Geen toegang of opslaan mislukt');return {ok:true};
});
export const makeDigitalProduct=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),prompt:z.string().trim().min(10).max(3000),format:z.enum(['pdf','app']),price_cents:z.number().int().min(0).max(1000000)}).parse(d)).handler(async({context,data})=>{
 const sb=context.supabase;const {data:shop}=await sb.from('shops').select('id,owner_id,language').eq('id',data.shopId).maybeSingle();const {data:admin}=await sb.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!shop||(shop.owner_id!==context.userId&&!admin)) throw new Error('Geen toegang');
 const {generateDigital,printablePdf}=await import('./digital.server');let generated;try{generated=await generateDigital({prompt:data.prompt,format:data.format,language:shop.language});}catch(e){console.error('Digital generation failed',e);throw new Error('AI kon het product niet maken. Je beschrijving blijft bewaard; probeer later opnieuw.');}
 const slug=`${slugify(generated.title).slice(0,65)}-${crypto.randomUUID().slice(0,6)}`;
 const {data:product,error}=await sb.from('products').insert({shop_id:shop.id,slug,name:generated.title,description:generated.description,price_cents:data.price_cents,category:'Digitale producten',is_digital:true,reading_content:generated.content,digital_format:data.format}).select('id,slug').single();if(error||!product) throw new Error('Product opslaan mislukt');
 if(data.format==='pdf'){
  const bytes=await printablePdf(generated.title,generated.content);const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const path=`${shop.id}/${product.id}.pdf`;const {error:upload}=await supabaseAdmin.storage.from('shop-media').upload(path,bytes,{contentType:'application/pdf',upsert:true});if(upload) throw new Error('Product is aangemaakt, maar PDF opslaan mislukt.');const {error:file}=await sb.from('product_files').upsert({shop_id:shop.id,product_id:product.id,url:path});if(file) throw new Error('PDF koppelen mislukt');
 }
 return {id:product.id,slug:product.slug,title:generated.title};
});
export const ownerDigitalFile=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({productId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
 const {data:product}=await context.supabase.from('products').select('shop_id').eq('id',data.productId).maybeSingle();if(!product) throw new Error('Geen toegang');const {data:shop}=await context.supabase.from('shops').select('owner_id').eq('id',product.shop_id).maybeSingle();const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!shop||(shop.owner_id!==context.userId&&!admin)) throw new Error('Geen toegang');
 const {data:file}=await context.supabase.from('product_files').select('url').eq('product_id',data.productId).maybeSingle();if(!file||!new RegExp(`^${product.shop_id}/[0-9a-f-]{36}\\.pdf$`).test(file.url)) throw new Error('PDF niet beschikbaar');const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {data:blob}=await supabaseAdmin.storage.from('shop-media').download(file.url);if(!blob) throw new Error('PDF niet beschikbaar');const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(const b of bytes) binary+=String.fromCharCode(b);return {base64:btoa(binary)};
});
