import type { Database } from '@/integrations/supabase/types';
export type LibraryProduct = Database['public']['Tables']['library_products']['Row'];
export function libraryPrice(original: number | string) { return Math.round(Number(original) * 100 / 2); }
export function libraryCheckout(handle: string) { return `https://www.winschoon.com/products/${encodeURIComponent(handle)}`; }
export function isLibraryType(type: string) { return type.startsWith('Digita'); }
export function stripHtml(html: string) { return html.replace(/<\/(?:p|li|h[1-6])>/gi, '\n\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); }

export type ReadLang='nl'|'en'|'ps';
export function isReadUrl(url:string){try{const u=new URL(url);return u.protocol==='https:'&&(u.hostname==='schoonwin.nl'||u.hostname==='www.schoonwin.nl');}catch{return false;}}
export function readUrlFor(p:{read_url_nl:string|null;read_url_en:string|null;read_url_ps:string|null},lang:ReadLang){const own=p[`read_url_${lang}`];if(own&&isReadUrl(own)) return own;const nl=p.read_url_nl;return nl&&isReadUrl(nl)?nl:null;}
export function libraryImages(images:unknown):string[]{return Array.isArray(images)?images.filter((x):x is string=>typeof x==='string'):[];}
