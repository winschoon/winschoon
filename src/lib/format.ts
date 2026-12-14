export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " en ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

/** Strips characters that would break a PostgREST `or()` filter. */
export function cleanSearch(q: string): string {
  return q.replace(/[,()%*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SPONSORED_LABEL = "Advertentie - via partnerlink";
export const SPONSORED_REL = "sponsored noopener";
/** Partnerlink naar onze eigen Shopify-winkel (bv. Printful-producten): geen advertentie. */
export const isOwnShopLink = (url?: string | null) => !!url && /^https:\/\/(www\.)?winschoon\.com\//i.test(url);
export const OWN_SHOP_LABEL = "Bestel via winschoon.com";
