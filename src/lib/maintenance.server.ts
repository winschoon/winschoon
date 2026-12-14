import {GatewayError} from '@lovable.dev/ai-gateway';
import {XMLParser,XMLValidator} from 'fast-xml-parser';
import {Parser} from 'htmlparser2';
import {maintenancePeriod,confirmedBroken,safeShopUrl} from './maintenance';
import {shopBase} from './shop-identity';
import {generateMaintenanceContent} from './maintenance-ai.server';
import {refreshSupplierProducts} from './doctor-cj.server';
import type {Database} from '@/integrations/supabase/types';
type Shop=Database['public']['Tables']['shops']['Row'];
async function fetchCheck(url:string){
 try{
  let current=url;
  for(let i=0;i<3;i++){
   const response=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(4000)});
   if(response.status>=300&&response.status<400){const location=response.headers.get('location');await response.body?.cancel();if(!location)return {status:response.status,text:'',mime:''};const next=new URL(location,current);if(next.origin!==new URL(url).origin)return {status:response.status,text:'',mime:''};current=next.href;continue;}
   const mime=response.headers.get('content-type')??'';const text=mime.includes('text')||mime.includes('xml')?(await response.text()).slice(0,300000):'';await response.body?.cancel().catch(()=>{});return {status:response.status,text,mime};
  }
  return {status:310,text:'',mime:''};
 }catch{return {status:0,text:'',mime:''};}
}
async function doctor(shop:Shop){
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const base=shopBase(shop);let fixed=0,checked=0;const flags:{path:string;reason:string}[]=[];
 const paths=['','/zoeken','/sitemap.xml','/feed.xml','/robots.txt'];
 const loaded=await Promise.all(paths.map(async path=>{checked++;return {path,...await fetchCheck(base+path)};}));
 for(const r of loaded){if(r.status<200||r.status>=300)flags.push({path:r.path||'/',reason:`Pagina/endpoint niet bereikbaar (${r.status||'timeout'}).`});if(r.path.endsWith('.xml')&&r.status===200){if(XMLValidator.validate(r.text)!==true)flags.push({path:r.path,reason:'Ongeldige XML.'});else {const parsed=new XMLParser().parse(r.text);if(r.path==='/sitemap.xml'&&!parsed.urlset)flags.push({path:r.path,reason:'Sitemap bevat geen urlset.'});if(r.path==='/feed.xml'&&!parsed.rss?.channel)flags.push({path:r.path,reason:'Feed bevat geen RSS-kanaal.'});}}}
 const home=loaded[0];const links=new Set<string>();if(home?.status===200){const parser=new Parser({onopentag(name,attrs){if(name==='a'&&attrs['href']){const url=safeShopUrl(attrs['href'],base);if(url)links.add(url);}}});parser.write(home.text);parser.end();}
 for(const url of [...links].slice(0,8)){const r=await fetchCheck(url);checked++;if(r.status<200||r.status>=300)flags.push({path:new URL(url).pathname,reason:`Interne link niet bereikbaar (${r.status||'timeout'}).`});}
 const {data:products,error}=await sb.from('products').select('*').eq('shop_id',shop.id).eq('active',true).order('doctor_checked_at',{ascending:true,nullsFirst:true}).order('id').limit(20);if(error)throw error;
 for(let i=0;i<(products?.length??0);i+=4){await Promise.all((products??[]).slice(i,i+4).map(async p=>{
 const pageResult=await fetchCheck(base+'/p/'+p.slug);checked++;if(confirmedBroken(pageResult.status)){const hidden=await sb.from('products').update({active:false,quality_reason:'Productpagina is verwijderd',quality_checked_at:null}).eq('id',p.id);if(hidden.error)throw hidden.error;fixed++;flags.push({path:p.slug,reason:'Defecte productpagina verborgen.'});return;}
 checked++;const issue=p.price_cents<=0?'Prijs moet groter zijn dan nul':!p.is_digital&&!p.is_affiliate&&(!p.cj_product_id||!p.cj_variant_id)?'Exacte CJ-koppeling ontbreekt':null;
 if(issue){const r=await sb.from('products').update({active:false,quality_reason:issue,quality_checked_at:null,doctor_checked_at:new Date().toISOString()}).eq('id',p.id);if(r.error)throw r.error;fixed++;flags.push({path:p.slug,reason:issue+'; product verborgen.'});return;}
 let imageStatus:number|null=null;if(p.image_url){const url=new URL(p.image_url,new URL(base).origin);if(url.protocol==='https:'&&url.origin===new URL(base).origin){const r=await fetchCheck(url.href);imageStatus=r.status;checked++;}else flags.push({path:p.slug,reason:'Externe foto vereist handmatige controle.'});}else imageStatus=404;
 if(imageStatus!==null&&confirmedBroken(imageStatus)){const r=await sb.from('products').update({active:false,quality_reason:'Productfoto ontbreekt of is verwijderd',quality_checked_at:null}).eq('id',p.id);if(r.error)throw r.error;fixed++;flags.push({path:p.slug,reason:'Defecte foto; product verborgen.'});}else if(imageStatus!==null&&(imageStatus<200||imageStatus>=300))flags.push({path:p.slug,reason:'Foto reageert niet betrouwbaar; niet automatisch verwijderd.'});
 const r=await sb.from('products').update({doctor_checked_at:new Date().toISOString(),...(!p.image_alt?{image_alt:p.name}:{})}).eq('id',p.id);if(r.error)throw r.error;if(!p.image_alt)fixed++;
 }));}
 const sourceable=(products??[]).filter(p=>!p.is_digital&&p.cj_product_id&&p.cj_variant_id);if(sourceable.length){const r=await refreshSupplierProducts(shop.id,sourceable);if('fixed' in r){fixed+=r.fixed;flags.push(...r.flags);}else flags.push({path:'CJ',reason:'CJ-account in gebruik; controle uitgesteld.'});}if(sourceable.length>2)flags.push({path:'CJ',reason:'Voorraad/prijscontrole rouleert: maximaal twee exacte varianten per uur.'});
 const patch:Database['public']['Tables']['shops']['Update']={};if(!shop.title_template?.includes('{shop}'))patch.title_template='{page} | {shop}';if(!shop.about)patch.about=shop.slogan||`${shop.name} · ${shop.niche??''}`;if(Object.keys(patch).length){const r=await sb.from('shops').update(patch).eq('id',shop.id);if(r.error)throw r.error;fixed+=Object.keys(patch).length;}
 // Sitemaps and feeds are generated from live rows, so changes are reflected without stale file regeneration.

 const missing=(products??[]).filter(p=>!p.description).slice(0,2);if(missing.length){const ai=await generateMaintenanceContent({kind:'doctor',language:shop.language,shop:{name:shop.name,niche:shop.niche},products:missing.map(p=>({id:p.id,name:p.name,description:p.description}))});for(const p of ai.products){const original=missing.find(x=>x.id===p.id);if(!original)throw new Error('AI_UNKNOWN_PRODUCT');const r=await sb.from('products').update({description:p.description,seo_description:p.meta,...(!original.is_digital?{active:false,quality_checked_at:null,quality_reason:'Beschrijving hersteld; kwaliteitscontrole vereist'}:{})}).eq('id',p.id);if(r.error)throw r.error;fixed++;}}
 return {fixed,checked,flags};
}
async function weeklySeo(shop:Shop){
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
 const [products,pages,views]=await Promise.all([sb.from('products').select('id,name,slug,description,seo_title,seo_description').eq('shop_id',shop.id).eq('active',true).order('id').limit(200),sb.from('pages').select('id,title,slug,body,seo_description').eq('shop_id',shop.id).order('id').limit(100),sb.from('page_views').select('pathname').eq('shop_id',shop.id).gte('created_at',new Date(Date.now()-90*86400000).toISOString()).order('created_at',{ascending:false}).limit(10000)]);if(products.error||pages.error||views.error)throw new Error('SEO-bronnen niet beschikbaar');
 const traffic=new Map<string,number>();for(const v of views.data??[])traffic.set(v.pathname,(traffic.get(v.pathname)??0)+1);
 const candidates=[...(products.data??[]).filter(p=>!p.seo_title||!p.seo_description).map(p=>({id:p.id,name:p.name,slug:p.slug,description:p.description,kind:'product',views:traffic.get(`/s/${shop.slug}/p/${p.slug}`)??0})),...(pages.data??[]).filter(p=>!p.seo_description&&!['privacybeleid','algemene-voorwaarden','retourbeleid'].includes(p.slug)).map(p=>({id:p.id,name:p.title,slug:p.slug,description:p.body,kind:'page',views:traffic.get(`/s/${shop.slug}/pagina/${p.slug}`)??0}))];
 const weak=candidates.sort((a,b)=>a.views-b.views).slice(0,2);
 if(!weak.length)return {fixed:0,checked:0,flags:[{path:'SEO',reason:'Alle SEO-teksten aanwezig; geen AI gebruikt.'}]};
 const ai=await generateMaintenanceContent({kind:'seo',language:shop.language,shop:{name:shop.name,niche:shop.niche},products:weak});let fixed=0;
 for(const p of ai.products){const source=weak.find(x=>x.id===p.id);if(!source)throw new Error('AI_UNKNOWN_PRODUCT');const r=source.kind==='product'?await sb.from('products').update({seo_title:p.title,seo_description:p.meta}).eq('id',p.id).eq('shop_id',shop.id):await sb.from('pages').update({title:p.title,seo_description:p.meta}).eq('id',p.id).eq('shop_id',shop.id);if(r.error)throw r.error;fixed++;}
 if(!ai.article.title||!ai.article.body||!ai.article.slug)throw new Error('AI_INCOMPLETE_ARTICLE');
 const slug=`gids-${maintenancePeriod('seo')}-${ai.article.slug}`.slice(0,80);
 const r=await sb.from('pages').upsert({shop_id:shop.id,slug,title:ai.article.title,body:ai.article.body,seo_description:ai.article.meta,faq:ai.article.faq,related_product_ids:(products.data??[]).slice(0,4).map(p=>p.id)},{onConflict:'shop_id,slug'});if(r.error)throw r.error;fixed++;
 return {fixed,checked:weak.length,flags:(views.data?.length??0)>=10000?[{path:'SEO',reason:'Analyse gebruikt de meest recente 10.000 paginaweergaven.'}]:[]};
}
export async function runMaintenance(kind:'doctor'|'seo',shopId:string){
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const owner=crypto.randomUUID();const {data:state,error:stateError}=await sb.from('shop_job_state').select('paused_reason').eq('kind',kind).single();if(stateError)throw stateError;if(state.paused_reason)return {paused:state.paused_reason};
 const {data:lock,error:lockError}=await sb.rpc('acquire_shop_job',{_kind:kind,_owner:owner});if(lockError)throw lockError;if(!lock)return {busy:true};
 let claimId:string|null=null;
 try{
 const {data:shop,error}=await sb.from('shops').select('*').eq('id',shopId).single();if(error||!shop)throw new Error('Winkel niet beschikbaar');
 const {data:claim,error:claimError}=await sb.from('shop_job_runs').insert({shop_id:shop.id,kind,period:maintenancePeriod(kind)}).select('id').single();if(claimError?.code==='23505')return {alreadyDone:true};if(claimError||!claim)throw new Error('Werklog niet beschikbaar');claimId=claim.id;
 const result=kind==='doctor'?await doctor(shop):await weeklySeo(shop);const saved=await sb.from('shop_job_runs').update({...result,status:result.flags.length?'flagged':'completed',finished_at:new Date().toISOString()}).eq('id',claim.id);if(saved.error)throw saved.error;return result;
 }catch(e){
 const reason=e instanceof GatewayError?`AI gestopt: ${e.code} (${e.httpStatus??0})`:e instanceof Error&&e.message.startsWith('AI_')?e.message:'Controle niet afgerond; handmatige controle nodig.';
 // Every unknown inference outcome is paused, not replayed; provider denials never receive probes.
 const pause=e instanceof GatewayError||e instanceof Error&&e.message.startsWith('AI_');if(pause)await sb.from('shop_job_state').update({paused_reason:reason,updated_at:new Date().toISOString()}).eq('kind',kind);
 if(claimId)await sb.from('shop_job_runs').update({status:pause?'paused':'error',flags:[{path:kind,reason}],finished_at:new Date().toISOString()}).eq('id',claimId);return {error:reason};
 }finally{await sb.from('shop_job_state').update({lease_until:null,lease_owner:null}).eq('kind',kind).eq('lease_owner',owner);}
}
