import {describe,it,expect} from 'vitest';
import {isLibraryType,libraryPrice,libraryCheckout} from '@/lib/library';
describe('Shared Winschoon library rules',()=>{
 it('imports every type starting with Digita, not physical unrelated types',()=>{expect(isLibraryType('Digitale planner (PDF)')).toBe(true);expect(isLibraryType('Digitaal voorleesboek')).toBe(true);expect(isLibraryType('Boek')).toBe(false);});
 it('includes e-books and online courses',()=>{expect(isLibraryType('E-books & gidsen')).toBe(true);expect(isLibraryType('Online cursus (PDF)')).toBe(true);expect(isLibraryType('Koffiebonen')).toBe(false);});
 it('always offers 50 percent off original library price',()=>{expect(libraryPrice('29.90')).toBe(1495);expect(libraryPrice(10)).toBe(500);expect(libraryPrice(0)).toBe(0);});
 it('applies the real 50 percent discount code at checkout',()=>expect(libraryCheckout('mijn-planner')).toBe('https://www.winschoon.com/discount/BIEB50?redirect=%2Fproducts%2Fmijn-planner'));
});
import {readUrlFor} from '@/lib/library';
describe('Read-along links',()=>{
 const p={read_url_nl:'https://www.winschoon.com/pages/gratis-lezen-beter-slapen-nl',read_url_en:null,read_url_ps:'https://www.winschoon.com/pages/gratis-lezen-beter-slapen-ps'};
 it('uses the visitor language link',()=>expect(readUrlFor(p,'ps')).toBe(p.read_url_ps));
 it('falls back to Dutch when a language is missing',()=>expect(readUrlFor(p,'en')).toBe(p.read_url_nl));
 it('shows the preview when no link exists',()=>expect(readUrlFor({read_url_nl:null,read_url_en:null,read_url_ps:null},'nl')).toBeNull());
 it('rejects links outside the winschoon.com reading pages',()=>expect(readUrlFor({read_url_nl:'https://evil.example/x',read_url_en:null,read_url_ps:null},'nl')).toBeNull());
 it('rejects the old schoonwin.nl host',()=>expect(readUrlFor({read_url_nl:'https://schoonwin.nl/gratis-lezen-beter-slapen-nl',read_url_en:null,read_url_ps:null},'nl')).toBeNull());
 it('accepts later parts of a reading page',()=>expect(readUrlFor({read_url_nl:'https://www.winschoon.com/pages/gratis-lezen-grip-op-je-geld-nl-deel-2',read_url_en:null,read_url_ps:null},'nl')).not.toBeNull());
});
import {matchReadingTitle} from '@/lib/library';
describe('Verified read-along catalogue matching',()=>{
 it('matches a page’s actual book title, not an invented URL',()=>expect(matchReadingTitle('Energie besparen in huis 2027 – gratis online lezen (Nederlands) – Schoonwin',[{id:'energy',title:'Energie Besparen in Huis 2027 – werkboek met meterstanden'}])).toBe('energy'));
 it('rejects unrelated and ambiguous title matches',()=>{expect(matchReadingTitle('Beter slapen – gratis online lezen (Nederlands)',[{id:'detox',title:'Digitale Detox 2027'}])).toBeNull();expect(matchReadingTitle('Mantelzorg Planner 2027 – gratis online lezen', [{id:'a',title:'Mantelzorg Planner 2027 – deel A'},{id:'b',title:'Mantelzorg Planner 2027 – deel B'}])).toBeNull();});
});
