import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowUpRight, Store, ShieldCheck, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { ShopLogo } from '@/components/shop/ShopLogo';
import { marketplaceQuery } from '@/lib/marketplace-queries';
import { collectionAssets } from '@/lib/collection-assets';
import { formatPrice } from '@/lib/format';
export const BUY_SHOP_FAQ = [
  { question: 'Wat zit er in een webshop?', answer: 'Een eigen naam, ontwerp, logo, winkelpagina’s, SEO, productfeed en telefoonapp. Bekijk per winkel de aanwezige producten en de echte bezoekers- en omzetcijfers.' },
  { question: 'Zijn bezoekers en omzet echt?', answer: 'Ja. De cijfers komen uit de winkelstatistieken over de laatste 90 dagen. Omzet telt alleen betaalde en verzonden bestellingen. Een nieuwe winkel kan nog nul bezoekers of omzet hebben.' },
  { question: 'Hoe verloopt de overdracht?', answer: 'Je neemt contact op met de verkoper, bevestigt je account en accepteert de overdracht. De platformeigenaar keurt de overdracht goed. Er is nog geen betaling binnen de marktplaats.' },
  { question: 'Moet ik bankgegevens aan Winschoon geven?', answer: 'Nee. Uitbetalingen horen bij de identiteits- en bankcontrole van de betaalprovider. Deze platformkoppeling is nog niet ingericht; bankgegevens worden niet in Winschoon verzameld.' },
  { question: 'Gaat alle automatisering direct werken?', answer: 'De planning is voorbereid. Fysieke producten vereisen een echte CJ-koppeling en een geslaagde kwaliteitscontrole. Sociale publicatie vereist gekoppelde kanalen. Uitbetalingen en eigen subdomeinen vereisen eerst platformconfiguratie.' },
];
export function BuyShopLanding() {
  const { data: shops } = useSuspenseQuery(marketplaceQuery);
  return <div className="min-h-screen bg-background"><SiteHeader /><main>
    <section className="relative isolate min-h-[380px] overflow-hidden bg-ink text-ink-foreground sm:min-h-[450px]">
      <img src={collectionAssets['boekenbaai']} alt="Leesaccessoires uit de Leeshoek-collectie" className="absolute inset-0 -z-20 h-full w-full object-cover" width={1600} height={900} fetchPriority="high" />
      <div className="absolute inset-0 -z-10 bg-ink/75" />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20"><p className="mb-4 text-sm font-semibold">WINSCHOON / WEBShops</p><h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Koop een kant-en-klare webshop</h1><p className="mt-5 max-w-xl text-lg">Een eigen winkel, een duidelijke prijs en echte cijfers. Kies uit het beschikbare aanbod.</p><div className="mt-7 flex flex-wrap gap-3"><Button asChild size="lg"><a href="#aanbod">Bekijk het aanbod<ArrowUpRight /></a></Button><Button asChild size="lg" variant="secondary"><Link to="/start">Liever zelf gratis starten</Link></Button></div></div>
    </section>
    <section className="mx-auto grid max-w-6xl gap-8 border-b border-border px-4 py-9 sm:grid-cols-3">{[[Store, 'Jouw eigen identiteit', 'Een naam, logo en winkelontwerp dat past bij de niche.'], [BookOpen, 'De gedeelde bibliotheek', 'Gratis lezen en luisteren waar beschikbaar, met 50% korting op bibliotheekdownloads.'], [ShieldCheck, 'Gecontroleerde overdracht', 'Een bevestigde koper en goedkeuring door de platformeigenaar.']].map(([Icon, title, body]) => { const I = Icon as typeof Store; return <div key={String(title)}><I className="mb-3 h-6 w-6 text-primary" /><h2 className="text-lg font-semibold">{String(title)}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{String(body)}</p></div>; })}</section>
    <section id="aanbod" className="mx-auto max-w-6xl px-4 py-10"><div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h2 className="text-2xl font-semibold">Beschikbaar aanbod</h2><Button asChild variant="outline"><Link to="/markt">Alle cijfers & contact<ArrowUpRight /></Link></Button></div>
      {!shops.length ? <div className="border-y border-border py-12"><h3 className="text-xl font-semibold">Nog geen winkels te koop</h3><p className="mt-3 max-w-xl text-sm text-muted-foreground">Nieuwe platformwinkels worden alleen in een handmatig aangevraagde batch van tien gemaakt, na zeven gezonde dagen. Er zijn geen negentig winkels automatisch aangemaakt.</p></div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shops.map(shop => <article key={shop.id} className="rounded-lg border border-border bg-card p-5"><ShopLogo name={shop.name} logoUrl={shop.logo_url} logoSvg={shop.logo_svg} variants={shop.logo_variants} color={shop.primary_color} className="h-12 w-12" /><h3 className="mt-4 text-xl font-semibold">{shop.name}</h3><p className="mt-2 text-sm text-muted-foreground">{shop.niche}</p><p className="mt-4 text-2xl font-semibold">{formatPrice(shop.asking_price_cents)}</p><dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm"><div><dt>Bezoekers · 90 dagen</dt><dd className="font-semibold">{shop.visitors_90}</dd></div><div><dt>Omzet · 90 dagen</dt><dd className="font-semibold">{formatPrice(shop.revenue_90)}</dd></div></dl><Button asChild className="mt-5 w-full" variant="outline"><Link to="/markt">Bekijk & contact<ArrowUpRight /></Link></Button></article>)}</div>}
    </section>
    <section className="mx-auto max-w-6xl border-t border-border px-4 py-10"><h2 className="mb-5 text-2xl font-semibold">Veelgestelde vragen</h2><div className="divide-y divide-border">{BUY_SHOP_FAQ.map(faq => <details key={faq.question} className="py-4"><summary className="cursor-pointer font-medium">{faq.question}</summary><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{faq.answer}</p></details>)}</div></section>
  </main><SiteFooter /></div>;
}