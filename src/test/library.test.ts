import {describe,it,expect} from 'vitest';
import {isLibraryType,libraryPrice,libraryCheckout} from '@/lib/library';
describe('Shared Winschoon library rules',()=>{
 it('imports every type starting with Digita, not physical unrelated types',()=>{expect(isLibraryType('Digitale planner (PDF)')).toBe(true);expect(isLibraryType('Digitaal voorleesboek')).toBe(true);expect(isLibraryType('Boek')).toBe(false);});
 it('always offers 50 percent off original library price',()=>{expect(libraryPrice('29.90')).toBe(1495);expect(libraryPrice(10)).toBe(500);expect(libraryPrice(0)).toBe(0);});
 it('keeps download checkout on Winschoon',()=>expect(libraryCheckout('mijn-planner')).toBe('https://www.winschoon.com/products/mijn-planner'));
});
import {readUrlFor} from '@/lib/library';
describe('Read-along links',()=>{
 const p={read_url_nl:'https://schoonwin.nl/gratis-lezen-beter-slapen-nl',read_url_en:null,read_url_ps:'https://schoonwin.nl/gratis-lezen-beter-slapen-ps'};
 it('uses the visitor language link',()=>expect(readUrlFor(p,'ps')).toBe(p.read_url_ps));
 it('falls back to Dutch when a language is missing',()=>expect(readUrlFor(p,'en')).toBe(p.read_url_nl));
 it('shows the preview when no link exists',()=>expect(readUrlFor({read_url_nl:null,read_url_en:null,read_url_ps:null},'nl')).toBeNull());
 it('rejects links outside schoonwin.nl',()=>expect(readUrlFor({read_url_nl:'https://evil.example/x',read_url_en:null,read_url_ps:null},'nl')).toBeNull());
});
