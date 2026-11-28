import {describe,it,expect} from 'vitest';
import {isLibraryType,libraryPrice,libraryCheckout} from '@/lib/library';
describe('Shared Winschoon library rules',()=>{
 it('imports every type starting with Digita, not physical unrelated types',()=>{expect(isLibraryType('Digitale planner (PDF)')).toBe(true);expect(isLibraryType('Digitaal voorleesboek')).toBe(true);expect(isLibraryType('Boek')).toBe(false);});
 it('always offers 50 percent off original library price',()=>{expect(libraryPrice('29.90')).toBe(1495);expect(libraryPrice(10)).toBe(500);expect(libraryPrice(0)).toBe(0);});
 it('keeps download checkout on Winschoon',()=>expect(libraryCheckout('mijn-planner')).toBe('https://www.winschoon.com/products/mijn-planner'));
});
