import type { Database } from '@/integrations/supabase/types';
export type LibraryProduct = Database['public']['Tables']['library_products']['Row'];
export function libraryPrice(original: number | string) { return Math.round(Number(original) * 100 / 2); }
export function libraryCheckout(handle: string) { return `https://www.winschoon.com/products/${encodeURIComponent(handle)}`; }
export function isLibraryType(type: string) { return type.startsWith('Digita'); }
export function stripHtml(html: string) { return html.replace(/<\/(?:p|li|h[1-6])>/gi, '\n\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); }
