import {isReadUrl,matchReadingTitle,type ReadLang,type LibraryProduct} from './library';
const host='https://schoonwin.nl';
async function getText(url:string){if(!isReadUrl(url))throw new Error('Ongeldige leesbron');const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('Leesbron niet beschikbaar');return r.text();}
function locations(xml:string){return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).filter((v):v is string=>!!v&&isReadUrl(v));}
export async function syncLibraryReadings(){
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const products:Pick<LibraryProduct,'id'|'title'|'read_url_nl'|'read_url_en'|'read_url_ps'>[]=[];for(let i=0;;i+=500){const{data,error}=await sb.from('library_products').select('id,title,read_url_nl,read_url_en,read_url_ps').order('id').range(i,i+499);if(error)throw new Error('Bibliotheek laden mislukt');products.push(...(data??[]));if((data?.length??0)<500)break;}
  const index=await getText(`${host}/wp-sitemap.xml`);const maps=locations(index).filter(u=>/^\/wp-sitemap-posts-page-\d+\.xml$/.test(new URL(u).pathname));
  const urls:string[]=[];for(const map of maps){urls.push(...locations(await getText(map)).filter(u=>/^\/gratis-lezen-.+-nl\/$/.test(new URL(u).pathname)));}
  let linked=0,unmatched=0,errors=0;
  for(let i=0;i<urls.length;i+=4){await Promise.all(urls.slice(i,i+4).map(async url=>{
    try {
      const html=await getText(url);const title=html.match(/<title>([^<]+)<\/title>/i)?.[1]??'';const id=matchReadingTitle(title,products);const product=products.find(p=>p.id===id);
      if(!product){unmatched++;return;}
      for(const lang of ['nl','en','ps'] as ReadLang[]){
        if(product[`read_url_${lang}`])continue;
        const languageUrl=url.replace(/-nl\/$/,`-${lang}/`);if(!urls.includes(languageUrl)&&lang==='nl')continue;
        if(lang!=='nl') { try{await getText(languageUrl);}catch{errors++;continue;} }
        const patch=lang==='nl'?{read_url_nl:languageUrl}:lang==='en'?{read_url_en:languageUrl}:{read_url_ps:languageUrl};
        const {error}=await sb.from('library_products').update(patch).eq('id',product.id).is(`read_url_${lang}`,null);
        if(error)throw new Error('Leeslink opslaan mislukt'); linked++;
      }
    } catch {errors++;}
  }));}
  return {linked,unmatched,errors};
}
