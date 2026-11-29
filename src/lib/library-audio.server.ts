import {isReadUrl,type ReadLang} from './library';
import {parseOriginalReading} from './library-audio-parser.server';
import {readingPart} from './library-audio';
export async function syncLibraryAudio(){
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
 const {data:books,error}=await sb.from('library_products').select('id,read_url_nl,read_url_en,read_url_ps').or('read_url_nl.not.is.null,read_url_en.not.is.null,read_url_ps.not.is.null').limit(1000);
 if(error)throw new Error('Bibliotheek laden mislukt');
 const tasks=(books??[]).flatMap(book=>(['nl','en','ps'] as ReadLang[]).flatMap(language=>{const url=book[`read_url_${language}`];return url&&isReadUrl(url)?[{book,language,url}]:[];}));
 let checked=0,recordings=0,errors=0;
 for(let i=0;i<tasks.length;i+=4)await Promise.all(tasks.slice(i,i+4).map(async({book,language,url})=>{
  const queue=[url];const visited=new Set<string>();let primary:string|null=null;let primaryChecked=false;
  while(queue.length&&visited.size<20){const page=queue.shift();if(!page||visited.has(page))continue;visited.add(page);
   try{
    const response=await fetch(page,{redirect:'manual',signal:AbortSignal.timeout(12000)});if(!response.ok)throw new Error('Leespagina niet bereikbaar');
    const html=await response.text();if(html.length>2000000)throw new Error('Leespagina te groot');
    const parsed=parseOriginalReading(html,page);if(!parsed.segments.length)throw new Error('Leestekst ontbreekt');
    const {error:saveError}=await sb.from('library_recordings').upsert({product_id:book.id,language,page_url:page,audio_url:parsed.audio_url,segments:parsed.segments,timeline:parsed.timeline,checked_at:new Date().toISOString()},{onConflict:'product_id,language,page_url'});
    if(saveError)throw saveError;checked++;if(parsed.audio_url)recordings++;
    if(page===url){primary=parsed.audio_url;primaryChecked=true;}
    queue.push(...parsed.parts.filter(p=>!visited.has(p)));
   }catch{errors++;}
  }
  // A missing recording is a verified absence; a failed fetch preserves the last known recording.
  if(primaryChecked){const patch=language==='nl'?{audio_url_nl:primary}:language==='en'?{audio_url_en:primary}:{audio_url_ps:primary};const {error:e}=await sb.from('library_products').update(patch).eq('id',book.id);if(e)errors++;}
 }));
 return {checked,recordings,errors};
}
export async function readCachedLibraryAudio(productId:string){
 const {publicClient}=await import('./public.server');
 const {data,error}=await publicClient().from('library_recordings').select('language,page_url,audio_url,segments,timeline,checked_at').eq('product_id',productId);
 if(error)throw new Error('Luisterversies laden mislukt');
 return (data??[]).sort((a,b)=>readingPart(a.page_url)-readingPart(b.page_url));
}