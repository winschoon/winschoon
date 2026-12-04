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

type FirstReading = {
 language: ReadLang; page_url: string; audio_url: string | null;
 segments: ReturnType<typeof parseOriginalReading>['segments'];
 timeline: ReturnType<typeof parseOriginalReading>['timeline']; checked_at: string;
};
const firstReadings=new Map<string,{expires:number;result:Promise<FirstReading[]>}>();
// Newly discovered books may be requested before the managed audio refresh runs.
// Read only the published source; never replace an existing verified cache entry.
async function firstReading(language:ReadLang,url:string):Promise<FirstReading[]>{
 if(!isReadUrl(url))return [];
 const key=language+':'+url;const previous=firstReadings.get(key);
 if(previous&&previous.expires>Date.now())return previous.result;
 if(firstReadings.size>=96)firstReadings.delete(firstReadings.keys().next().value!);
 const result=(async()=>{
  try{
   const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(6000)});
   if(!response.ok)return [];
   const html=await response.text();if(html.length>2000000)return [];
   const parsed=parseOriginalReading(html,url);
   // Multi-part books are assembled by the managed refresh, never shown partially.
   if(!parsed.segments.length||parsed.parts.some(part=>part!==url))return [];
   return [{language,page_url:url,audio_url:parsed.audio_url,segments:parsed.segments,timeline:parsed.timeline,checked_at:new Date().toISOString()}];
  }catch{return [];}
 })();
 firstReadings.set(key,{expires:Date.now()+300000,result});return result;
}

export async function readCachedLibraryAudio(productId:string){
 const {publicClient}=await import('./public.server');
 const {data,error}=await publicClient().from('library_recordings').select('language,page_url,audio_url,segments,timeline,checked_at').eq('product_id',productId);
 if(error)throw new Error('Luisterversies laden mislukt');
 if(data?.length)return data.sort((a,b)=>readingPart(a.page_url)-readingPart(b.page_url));
 // Public RLS must also permit the book itself before any source is fetched.
 const {data:book,error:bookError}=await publicClient().from('library_products').select('read_url_nl,read_url_en,read_url_ps').eq('id',productId).maybeSingle();
 if(bookError)throw new Error('Leesbronnen laden mislukt');
 if(!book)return [];
 const fresh=await Promise.all((['nl','en','ps'] as ReadLang[]).map(language=>{
  const url=book[`read_url_${language}`];return url?firstReading(language,url):Promise.resolve([]);
 }));
 return fresh.flat();
}