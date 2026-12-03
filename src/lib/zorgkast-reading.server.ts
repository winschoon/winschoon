import { parseOriginalReading } from './library-audio-parser.server';
import { isReadUrl } from './library';

type Reading = ReturnType<typeof parseOriginalReading> & {url:string};
const cache = new Map<string,{expires:number;reading:Reading}>();
export async function fetchZorgkastReading(url:string):Promise<Reading> {
  if(!isReadUrl(url))throw new Error('Ongeldige leesbron');
  const known=cache.get(url);if(known&&known.expires>Date.now())return known.reading;
  const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new Error('Bestaande leesversie is tijdelijk niet bereikbaar.');
  if(Number(response.headers.get('content-length'))>2000000)throw new Error('Leesbron te groot');
  const html=await response.text();if(html.length>2000000)throw new Error('Leesbron te groot');
  const parsed=parseOriginalReading(html,url);
  if(!parsed.segments.length)throw new Error('Bestaande leestekst niet gevonden.');
  const reading={...parsed,url};
  if(cache.size>=1000)cache.clear();
  cache.set(url,{expires:Date.now()+3600000,reading});
  return reading;
}
