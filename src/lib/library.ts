import type { Database } from '@/integrations/supabase/types';
export type LibraryProduct = Database['public']['Tables']['library_products']['Row'];
export function libraryPrice(original: number | string) { return Math.round(Number(original) * 100); }
export function libraryCheckout(handle: string) { return `https://www.winschoon.com/products/${encodeURIComponent(handle)}`; }
export function isLibraryType(type: string) { return type.startsWith('Digita') || type === 'E-books & gidsen' || type.startsWith('Online cursus'); }
export function stripHtml(html: string) { return html.replace(/<\/(?:p|li|h[1-6])>/gi, '\n\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); }

export type ReadLang='nl'|'en'|'ps';
export const libraryPdfSlug = (id: string, language: ReadLang) => `bibliotheek-${id}-${language}`;
export function libraryPdfProduct<T extends { slug: string; is_digital: boolean }>(products: T[], id: string, language: string) {
  if (language !== 'nl' && language !== 'en' && language !== 'ps') return undefined;
  return products.find(p => p.is_digital && p.slug === libraryPdfSlug(id, language));
}
export function isReadUrl(url:string){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='www.winschoon.com'&&!u.port&&!u.username&&!u.password&&/^\/pages\/gratis-lezen-[a-z0-9-]+-(nl|en|ps)(-deel-\d+)?$/.test(u.pathname)&&!u.search&&!u.hash;}catch{return false;}}
export function readUrlFor(p:{read_url_nl:string|null;read_url_en:string|null;read_url_ps:string|null},lang:ReadLang){const own=p[`read_url_${lang}`];if(own&&isReadUrl(own)) return own;const nl=p.read_url_nl;return nl&&isReadUrl(nl)?nl:null;}

export function libraryReadingSource(product: Pick<LibraryProduct, 'read_url_nl' | 'read_url_en' | 'read_url_ps'>, language: ReadLang) {
  const languages: ReadLang[] = [language, 'nl', 'en', 'ps'];
  for (const candidate of languages) {
    const url = product[`read_url_${candidate}`];
    if (url && isReadUrl(url)) return { language: candidate, url };
  }
  return null;
}

export function libraryImages(images:unknown):string[]{return Array.isArray(images)?images.filter((x):x is string=>typeof x==='string'):[];}

function readingKey(value:string){return value.replace(/&#(\d+);/g,(_,n:string)=>String.fromCodePoint(Number(n))).replace(/&#x([a-f0-9]+);/gi,(_,n:string)=>String.fromCodePoint(parseInt(n,16))).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
export function matchReadingTitle(title:string,products:{id:string;title:string}[]) {
  const key=readingKey(title).split('-gratis-online-lezen')[0];if(!key||key.length<8)return null;
  const matches=products.filter(p=>{const product=readingKey(p.title);return product===key||product.startsWith(`${key}-`);});
  return matches.length===1?matches[0]?.id??null:null;
}
