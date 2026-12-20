export const SITE_URL = 'https://webshop.winschoon.com';
/** Resolves a stored image path against the site and returns it only when it stays on this site. */
export function sameSiteUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try { const url = new URL(value, SITE_URL); return url.origin === new URL(SITE_URL).origin ? url : null; } catch { return null; }
}
export const PLATFORM_ORIGIN = SITE_URL;
export type ShopIdentity = { slug: string; name: string; slogan: string | null; about: string | null; logo_url: string | null; contact_email: string | null; verified_domain: string | null; google_verification: string | null; title_template: string };
export function shopBase(s: Pick<ShopIdentity,'slug'|'verified_domain'>) { return `${s.verified_domain ? `https://${s.verified_domain}` : PLATFORM_ORIGIN}/s/${s.slug}`; }
export function shopTitle(s: Pick<ShopIdentity,'name'|'title_template'>, page: string) { return (s.title_template || '{page} | {shop}').replaceAll('{shop}',s.name).replaceAll('{page}',page); }
export function shopHead(s: ShopIdentity, page: string, suffix = '', description?: string) {
  const url = shopBase(s) + suffix;
  const logo = `${shopBase(s)}/logo.png`;
  const desc = description || s.about || s.slogan || s.name;
  return {
    meta: [{ title: shopTitle(s,page) }, { name: 'description', content: desc }, { property: 'og:title', content: shopTitle(s,page) }, { property: 'og:description', content: desc }, { property: 'og:type', content: 'website' }, { property: 'og:url', content: url }, { name: 'twitter:card', content: 'summary' }, ...(s.google_verification ? [{ name: 'google-site-verification', content: s.google_verification }] : [])],
    links: [{ rel: 'canonical', href: url }, { rel: 'icon', type: 'image/svg+xml', href: `${shopBase(s)}/favicon.svg` }],
    scripts: [{ type: 'application/ld+json', children: JSON.stringify([{ '@context': 'https://schema.org', '@type': 'Organization', '@id': `${shopBase(s)}#organization`, name: s.name, logo, url: shopBase(s), contactPoint: { '@type': 'ContactPoint', url: shopBase(s), ...(s.contact_email ? {email:s.contact_email} : {}), contactType: 'customer service' } }, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${shopBase(s)}#website`, name: s.name, url: shopBase(s), publisher: { '@id': `${shopBase(s)}#organization` } }]) }],
  };
}
export function liveStatus(m: { visitors_now: number; visitors_today: number; broken_pages: unknown }) { return Array.isArray(m.broken_pages) && m.broken_pages.length > 0 ? 'broken' : m.visitors_now > 0 ? 'active' : m.visitors_today === 0 ? 'quiet' : 'visited'; }
export function isAmsterdamSummaryTime(date: Date) { return new Intl.DateTimeFormat('en-GB',{ timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23', minute: '2-digit' }).format(date) === '08:00'; }
