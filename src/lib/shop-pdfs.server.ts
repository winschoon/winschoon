import {createHash,createHmac} from 'node:crypto';
import {SITE_URL} from './shop-identity';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/integrations/supabase/types';
import {libraryPrice} from './library';
import {PDF_LANGUAGES} from './shop-pdfs';
type SB=SupabaseClient<Database>;
export async function attachShopPdf(sb:SB,fileId:string,shopId:string,productId:string|null,libraryId:string|null){
 const {data:file,error}=await sb.from('shop_pdf_files').select('*').eq('id',fileId).eq('shop_id',shopId).single();if(error||!file)throw new Error('PDF niet gevonden');
 let target=productId;
 if(libraryId){
  const {data:book}=await sb.from('library_products').select('id,title,description,original_price').eq('id',libraryId).single();if(!book)throw new Error('Boek niet gevonden');
  const slug=`bibliotheek-${book.id}-${file.language}`;
  const {data:existing}=await sb.from('products').select('id').eq('shop_id',shopId).eq('slug',slug).maybeSingle();
  target=existing?.id??null;
  if(!target){const {data:created,error:createError}=await sb.from('products').insert({shop_id:shopId,slug,name:`${book.title} (${file.language.toUpperCase()})`.slice(0,200),description:book.description.slice(0,2000),price_cents:libraryPrice(book.original_price),image_url:`/api/public/library-image/${book.id}`,is_digital:true,is_affiliate:false,supplier:'Winschoon bibliotheek',category:'Bibliotheek',active:false}).select('id').single();if(createError||!created)throw new Error('PDF-product aanmaken mislukt');target=created.id;}
 }
 if(target){const {data:p}=await sb.from('products').select('id,is_digital').eq('id',target).eq('shop_id',shopId).single();if(!p?.is_digital)throw new Error('Kies een digitaal product van deze winkel');}
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 // All authorization is performed by the caller; privileged mirroring keeps legacy product-file readers compatible.
 if(target){const {error:linkError}=await supabaseAdmin.from('product_files').upsert({shop_id:shopId,product_id:target,url:file.storage_path,storage_path:file.storage_path,original_filename:file.original_filename,language:file.language});if(linkError)throw new Error('Bestand koppelen mislukt');}
 const {error:saveError}=await sb.from('shop_pdf_files').update({product_id:target,library_product_id:libraryId}).eq('id',file.id).eq('shop_id',shopId);if(saveError)throw new Error('PDF-koppeling opslaan mislukt');
 if(target&&libraryId){const{error:activeError}=await sb.from('products').update({active:true}).eq('id',target).eq('shop_id',shopId);if(activeError)throw new Error('PDF opgeslagen, product activeren mislukt');}
 return target;
}
export function tokenHash(token:string){return createHash('sha256').update(token).digest('hex');}
function tokenFor(orderId:string,fileId:string){const secret=process.env['PDF_DOWNLOAD_SECRET'];if(!secret)throw new Error('Privédownloads nog niet ingesteld');return createHmac('sha256',secret).update(`pdf:${orderId}:${fileId}`).digest('hex');}
export async function orderDownloadLinks(orderId:string){
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
 const {data:o,error}=await sb.from('orders').select('id,shop_id,status,payment_verified_at,stripe_session_id,items').eq('id',orderId).single();
 if(error||!o?.payment_verified_at||!['betaald','verzonden'].includes(o.status)||!o.stripe_session_id?.startsWith('cs_live_'))return [];
 const ids=(o.items as {product_id:string}[]).map(i=>i.product_id);
 const {data:files,error:fileError}=await sb.from('shop_pdf_files').select('id,original_filename,product_id,language').eq('shop_id',o.shop_id).in('product_id',ids);if(fileError)throw new Error('Downloads ophalen mislukt');
 const links:{name:string;url:string}[]=[];
 for(const file of files??[]){if(!PDF_LANGUAGES.includes(file.language as typeof PDF_LANGUAGES[number]))continue;const token=tokenFor(o.id,file.id);
  const {error:insertError}=await sb.from('order_pdf_downloads').upsert({order_id:o.id,file_id:file.id,token_hash:tokenHash(token)},{onConflict:'order_id,file_id',ignoreDuplicates:true});if(insertError)throw new Error('Downloadrecht opslaan mislukt');
  links.push({name:file.original_filename,url:`${SITE_URL}/download/${token}`});
 }
 return links;
}
export async function servePrivatePdf(token:string){
 if(!/^[a-f0-9]{64}$/.test(token))return new Response('Ongeldige downloadlink',{status:404,headers:{'Cache-Control':'no-store'}});
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
 const {data,error}=await sb.rpc('claim_pdf_download',{_hash:tokenHash(token)});const file=data?.[0];
 if(error)return new Response('Download tijdelijk niet beschikbaar',{status:503,headers:{'Cache-Control':'no-store'}});
 if(!file)return new Response('Deze link is verlopen of vijf keer gebruikt.',{status:410,headers:{'Cache-Control':'no-store'}});
 const {data:signed,error:signError}=await sb.storage.from('shop-pdfs').createSignedUrl(file.storage_path,60);if(signError||!signed)return new Response('Bestand niet beschikbaar',{status:404,headers:{'Cache-Control':'no-store'}});
 const response=await fetch(signed.signedUrl,{redirect:'manual'});if(!response.ok)return new Response('Bestand niet beschikbaar',{status:404,headers:{'Cache-Control':'no-store'}});
 return new Response(response.body,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="download.pdf"; filename*=UTF-8''${encodeURIComponent(file.original_filename)}`,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
}
