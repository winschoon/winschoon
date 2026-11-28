import { z } from 'zod';
import { isLibraryType, stripHtml } from './library';
const sourceProduct = z.object({id:z.number(),title:z.string(),handle:z.string(),body_html:z.string().nullable(),product_type:z.string(),tags:z.array(z.string()).default([]),variants:z.array(z.object({price:z.string()})),images:z.array(z.object({src:z.string()}))});
export async function syncLibraryCatalogue() {
 const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
 let imported=0, pages=0;
 for(let page=1; ;page++) {
  const response=await fetch(`https://www.winschoon.com/products.json?limit=250&page=${page}`, {redirect:'error'});
  if(!response.ok) throw new Error(`Winschoon productfeed reageert niet (${response.status}). Probeer later opnieuw.`);
  const batch=z.object({products:z.array(sourceProduct)}).parse(await response.json()).products;
  if(!batch.length) break;
  pages++;
  const rows=batch.filter(p=>isLibraryType(p.product_type)).map(p=>({source_id:String(p.id),title:p.title,handle:p.handle,description:stripHtml(p.body_html??''),product_type:p.product_type,image:p.images[0]?.src??null,images:p.images.map(i=>i.src).slice(0,40),original_price:Math.max(0,Number(p.variants[0]?.price)||0),language:p.tags.find(t=>t.startsWith('taal-'))?.slice(5)??'nl',synced_at:new Date().toISOString()}));
  if(rows.length){const result=await sb.from('library_products').upsert(rows,{onConflict:'source_id'});if(result.error) throw new Error('Bibliotheek opslaan mislukt.'); imported+=rows.length;}
 }
 return {imported,pages};
}
