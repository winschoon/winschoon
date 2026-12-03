// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readingFamilies, zorgkastReadingFamilies, zorgkastReadingUrl } from '@/lib/zorgkast-readings';
import { loadZorgkastReading } from '@/lib/zorgkast-reading';
import {parseOriginalReading} from '@/lib/library-audio-parser.server';
import {readFileSync,readdirSync,existsSync} from 'node:fs';

afterEach(()=>vi.unstubAllGlobals());
describe('existing Zorgkast reading editions',()=>{
  it('ships all 210 original reading parts and every linked part with valid audio and text',async()=>{
    const root='public/zorgkast-readings/';const files=readdirSync(root);
    expect(files).toHaveLength(210);
    for(const family of readingFamilies)for(const language of ['nl','en','ps'])expect(files).toContain(`${family}-${language}.json`);
    for(const file of files){
      const source=JSON.parse(readFileSync(root+file,'utf8'));
      vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify(source))));
      const match=file.match(/^(.*)-(nl|en|ps)(?:-deel-(\d+))?\.json$/)!;
      const loaded=await loadZorgkastReading(match[1] as typeof readingFamilies[number],match[2] as 'nl'|'en'|'ps',Number(match[3]??1));
      expect(loaded.url).toBe(`https://www.winschoon.com/pages/gratis-lezen-${file.replace('.json','')}`);
      expect(loaded.audio_url).toBeTruthy();
      for(const link of loaded.parts)expect(existsSync(root+link.split('/gratis-lezen-')[1]+'.json')).toBe(true);
    }
  });
  it('keeps the complete course and 30-day book distinct',()=>{
    expect(zorgkastReadingFamilies('Grip op je Geld 2027 – de complete cursus (8 lessen + werkboek)')).toEqual(['grip-op-je-geld']);
    expect(zorgkastReadingFamilies('Grip op je geld: in 30 dagen rust in je portemonnee')).toEqual(['grip-op-je-geld-30-dagen']);
    expect(zorgkastReadingFamilies('Minder scherm, meer leven: in 30 dagen minder op je telefoon')).toEqual([]);
    expect(zorgkastReadingFamilies('Digitale Fotolijst van Acryl 5 inch')).toEqual([]);
  });
  it('includes all five existing books for the Rust bundle and all 35 known families',()=>{
    expect(readingFamilies).toHaveLength(35);
    expect(new Set(readingFamilies).size).toBe(35);
    expect(zorgkastReadingFamilies('Rust in je Hoofd 2027 – 5 werkboeken + 5 Nederlandse audio-oefeningen (bundel)')).toHaveLength(5);
    expect(zorgkastReadingUrl('grip-op-je-geld','ps',3)).toBe('https://www.winschoon.com/pages/gratis-lezen-grip-op-je-geld-ps-deel-3');
  });
  it('extracts existing text, recording and next part without generating anything',async()=>{
    const url=zorgkastReadingUrl('ai-werkwijzer','en');
    const audio='https://schoonwin.nl/wp-content/uploads/2026/11/existing.mp3';
    const html=`<div id="wl-lezer"><audio src="${audio}" data-sync='[{"s":0,"e":[0]}]'></audio><div class="wl-tekst"><h2>Existing chapter</h2><p>Original full text.</p></div><a href="${url}-deel-2">Next</a><script>doNotExecute()</script></div>`;
    const parsed=parseOriginalReading(html,url);
    const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({...parsed,url})));
    vi.stubGlobal('fetch',fetcher);
    const result=await loadZorgkastReading('ai-werkwijzer','en',1);
    expect(result.audio_url).toBe(audio);
    expect(result.segments).toEqual([{tag:'h2',text:'Existing chapter'},{tag:'p',text:'Original full text.'}]);
    expect(result.parts).toEqual([`${url}-deel-2`]);
    expect(fetcher).toHaveBeenCalledWith('/zorgkast-readings/ai-werkwijzer-en.json');
  });
  it('rejects arbitrary sources before any network request',async()=>{
    const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
    await expect(loadZorgkastReading('https://example.com/private' as never,'nl',1)).rejects.toThrow('Ongeldige leesversie');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
