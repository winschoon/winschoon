import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {shopAccess} from './shop-access';
import {productPdfInput} from './product-pdf';
import {PDF_LANGUAGES,pdfLanguage,pdfFilename} from './shop-pdfs';
async function pdfAccess(sb:Parameters<typeof shopAccess>[0],id:string){const role=await shopAccess(sb,id);if(role!=='owner'&&role!=='manager')throw new Error('Alleen de eigenaar en Beheerder mogen PDF’s beheren');}
export const listShopPdfs=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
 await pdfAccess(context.supabase,data.shopId);const {data:files,error}=await context.supabase.from('shop_pdf_files').select('*').eq('shop_id',data.shopId).order('original_filename');if(error)throw new Error('Bestanden laden mislukt');return files??[];
});
export const uploadShopPdf=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),replaceId:z.string().uuid().optional(),pdf:productPdfInput,language:z.enum(PDF_LANGUAGES).optional()}).parse(d)).handler(async({context,data})=>{
 const sb=context.supabase;await pdfAccess(sb,data.shopId);const {data:shop}=await sb.from('shops').select('slug').eq('id',data.shopId).single();if(!shop)throw new Error('Winkel niet gevonden');
 const bytes=await (await import('./product-pdf.server')).validateProductPdf(data.pdf);let path=`${shop.slug}/${pdfFilename(data.pdf.name)}`;
 let old:Awaited<ReturnType<typeof listShopPdfs>>[number]|null=null;
 if(data.replaceId){const {data:row}=await sb.from('shop_pdf_files').select('*').eq('id',data.replaceId).eq('shop_id',data.shopId).single();if(!row)throw new Error('Bestand niet gevonden');old=row;path=row.storage_path;}
 const{error:upError}=await sb.storage.from('shop-pdfs').upload(path,bytes,{contentType:'application/pdf',upsert:!!old});if(upError)throw new Error('PDF uploaden mislukt; deze bestandsnaam bestaat mogelijk al');
 const values={shop_id:data.shopId,storage_path:path,original_filename:data.pdf.name,language:data.language??pdfLanguage(data.pdf.name)};
 const result=old?await sb.from('shop_pdf_files').update(values).eq('id',old.id).select('id').single():await sb.from('shop_pdf_files').insert(values).select('id').single();if(result.error||!result.data)throw new Error('Bestandsgegevens opslaan mislukt');
 if(old?.product_id){const{attachShopPdf}=await import('./shop-pdfs.server');await attachShopPdf(sb,old.id,data.shopId,old.product_id,old.library_product_id);}
 return {id:result.data.id};
});
export const linkShopPdf=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),id:z.string().uuid(),productId:z.string().uuid().nullable(),libraryId:z.string().uuid().nullable()}).parse(d)).handler(async({context,data})=>{
 await pdfAccess(context.supabase,data.shopId);const{attachShopPdf}=await import('./shop-pdfs.server');await attachShopPdf(context.supabase,data.id,data.shopId,data.productId,data.libraryId);return{ok:true};
});
export const deleteShopPdf=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),id:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
 const sb=context.supabase;await pdfAccess(sb,data.shopId);const{data:file}=await sb.from('shop_pdf_files').select('*').eq('id',data.id).eq('shop_id',data.shopId).single();if(!file)throw new Error('Bestand niet gevonden');
 const{error}=await sb.storage.from('shop-pdfs').remove([file.storage_path]);if(error)throw new Error('Bestand verwijderen mislukt');
 const{error:rowError}=await sb.from('shop_pdf_files').delete().eq('id',file.id);if(rowError)throw new Error('Bestandsgegevens verwijderen mislukt');
 if(file.product_id){const {supabaseAdmin}=await import('@/integrations/supabase/client.server');await supabaseAdmin.from('product_files').delete().eq('product_id',file.product_id).eq('url',file.storage_path);await sb.from('products').update({active:false}).eq('id',file.product_id).eq('shop_id',data.shopId);}
 return{ok:true};
});
