import { z } from 'zod';
import { isOriginalAudio, readingSegmentSchema, readingTimelineSchema } from './library-audio';
import { isReadUrl, type ReadLang } from './library';
import { readingFamilies, type ReadingFamily } from './zorgkast-readings';

const readingSchema=z.object({
  url:z.string().refine(isReadUrl),
  audio_url:z.string().refine(isOriginalAudio).nullable(),
  segments:z.array(readingSegmentSchema).min(1),
  timeline:readingTimelineSchema,
  parts:z.array(z.string().refine(isReadUrl)),
});
export async function loadZorgkastReading(family:ReadingFamily,language:ReadLang,part:number) {
  if(!readingFamilies.includes(family)||!['nl','en','ps'].includes(language)||!Number.isInteger(part)||part<1||part>20)throw new Error('Ongeldige leesversie');
  const response=await fetch(`/zorgkast-readings/${family}-${language}${part>1?`-deel-${part}`:''}.json`);
  if(!response.ok)throw new Error('Leesversie niet beschikbaar');
  return readingSchema.parse(await response.json());
}
