export const PDF_LANGUAGES = ['nl','en','ps','fa','de','fr'] as const;
export type PdfLanguage = typeof PDF_LANGUAGES[number];
export const DOWNLOAD_DAYS = 7;
export const DOWNLOAD_LIMIT = 5;
export function pdfLanguage(filename: string): PdfLanguage {
 const code=filename.match(/-(nl|en|ps|fa|de|fr)\.pdf$/i)?.[1]?.toLowerCase();
 return PDF_LANGUAGES.find(l=>l===code)??'nl';
}
export function pdfFilename(name: string) {
 const clean=name.normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu,'-').replace(/\.pdf$/i,'').slice(0,175).trim();
 return `${clean||'bestand'}.pdf`;
}
export function pdfTitleKey(value: string) {
 return value.replace(/-(nl|en|ps|fa|de|fr)\.pdf$/i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' en ').replace(/[^a-z0-9]+/g,' ').trim();
}
/** Unique exact title or full filename-title prefix only; no translated guesses. */
export function matchPdfTitle<T extends {id:string;title:string}>(filename: string, products: T[]): T|null {
 const key=pdfTitleKey(filename);if(key.length<8)return null;
 const exact=products.filter(p=>pdfTitleKey(p.title)===key);if(exact.length===1)return exact[0]??null;if(exact.length>1)return null;
 const candidates=products.filter(p=>pdfTitleKey(p.title).startsWith(`${key} `));
 return candidates.length===1?candidates[0]??null:null;
}
export function downloadAllowed(expiresAt: string, count: number, now=Date.now()) {
 return Number.isFinite(Date.parse(expiresAt))&&Date.parse(expiresAt)>now&&count>=0&&count<DOWNLOAD_LIMIT;
}
