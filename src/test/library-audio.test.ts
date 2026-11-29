import {describe,it,expect} from 'vitest';
import {parseOriginalReading} from '@/lib/library-audio-parser.server';
import {activeReadingCue,isOriginalAudio,readingPart} from '@/lib/library-audio';
import {isReadUrl} from '@/lib/library';
const page='https://www.winschoon.com/pages/gratis-lezen-dichter-bij-elkaar-nl';
const mp3='https://schoonwin.nl/wp-content/uploads/2026/11/stem-gratis-lezen-dichter-bij-elkaar-nl-202611280744.mp3';
const html=`<div id="wl-lezer"><audio src="${mp3}" data-sync='[{"s":0,"e":[0]},{"s":47.54,"e":[1]}]'></audio><div class="wl-tekst"><h2>Dichter bij elkaar</h2><p>Lees &amp; luister samen.<script>unsafe()</script></p></div><a href="/pages/gratis-lezen-dichter-bij-elkaar-nl-deel-2">Deel 2</a><a href="/pages/gratis-lezen-ander-boek-nl">Ander boek</a></div>`;
describe('Original recordings and synchronized reading',()=>{
 it('retains exactly the original mp3 and sanitized synchronized text',()=>{const parsed=parseOriginalReading(html,page);expect(parsed.audio_url).toBe(mp3);expect(parsed.segments).toEqual([{tag:'h2',text:'Dichter bij elkaar'},{tag:'p',text:'Lees & luister samen.'}]);expect(parsed.timeline).toEqual([{s:0,e:[0]},{s:47.54,e:[1]}]);});
 it('uses the source timeline to switch highlighted paragraphs at 47.54 seconds',()=>{const timeline=parseOriginalReading(html,page).timeline;expect(activeReadingCue(timeline,0)).toBe(0);expect(activeReadingCue(timeline,47)).toBe(0);expect(activeReadingCue(timeline,47.54)).toBe(1);});
 it('never invents audio when a recording is absent',()=>expect(parseOriginalReading(html.replace(`src="${mp3}"`,''),page).audio_url).toBeNull());
 it('accepts original uploads only and refuses arbitrary URLs',()=>{expect(isOriginalAudio(mp3)).toBe(true);expect(isOriginalAudio('https://evil.example/voice.mp3')).toBe(false);expect(isOriginalAudio('https://schoonwin.nl/not-uploads/voice.mp3')).toBe(false);});
 it('discovers only later parts from the same book and language',()=>{expect(parseOriginalReading(html,page).parts).toEqual([`${page}-deel-2`]);expect(readingPart(`${page}-deel-3`)).toBe(3);});
 it('refuses unsafe page URLs before fetching them',()=>{expect(isReadUrl(`${page}#fragment`)).toBe(false);expect(isReadUrl(page.replace('www.winschoon.com','www.winschoon.com:8443'))).toBe(false);});
 it('discards cues referencing absent paragraphs',()=>expect(parseOriginalReading(html.replace('"e":[1]','"e":[99]'),page).timeline).toEqual([]));
});