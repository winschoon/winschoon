import { collectionAssets } from "@/lib/collection-assets";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Sparkles, Wand2, Store } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SearchBar } from "@/components/site/SearchBar";
import { ShopLogo } from "@/components/shop/ShopLogo";
import { homeQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";


export const Route = createFileRoute("/")({
  head: () => ({
    links: [{rel:"icon",href:"/favicon.svg",type:"image/svg+xml"},{rel:"canonical",href:"https://webshop.winschoon.com/"}],
    meta: [
      { title: "WINSCHOON - Gratis je eigen AI-webshop" },
      { name: "description", content: "Start gratis met e-mail of Google en één tot drie richtingen. Je winkel en planning worden automatisch voorbereid." },
      { property: "og:title", content: "WINSCHOON - Gratis je eigen AI-webshop" },
      { property: "og:description", content: "Start je Winschoon-winkel met e-mail of Google en je eigen richtingen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "google-site-verification", content: "xcc-0V-o79ltAPYx7359TJxGror1ALcSp35fbfSyflg" },
    ],
  }),
  loader: async ({ context }) => {
    const data = await context.queryClient.ensureQueryData(homeQuery);
    if(data.domainShop) throw redirect({to:'/s/$slug',params:{slug:data.domainShop}});
    return data;
  },
  component: Index,
});

function Index() {
  const { t } = useLang();
  const { data } = useSuspenseQuery(homeQuery);
  const steps = [
    { icon: Store, text: t.step1 },
    { icon: Sparkles, text: t.step2 },
    { icon: Wand2, text: t.step3 },
  ];
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="home-intro">
          <div className="relative mx-auto max-w-4xl px-4 pb-14 pt-16 text-center sm:pt-24">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {t.tagline}
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.05] sm:text-6xl">WINSCHOON</h1>
            <p className="mt-4 text-2xl font-semibold">{t.heroTitle}</p>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{t.heroSub}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/start" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft">{t.startFree}</Link>
              <Link to="/koop-webshop" className="rounded-full border border-border bg-card px-6 py-3 font-semibold">Kant-en-klare webshop kopen</Link>
              <a href="#winkels" className="rounded-full border border-border bg-card px-6 py-3 font-semibold">{t.exploreShops}</a>
            </div>
            <div className="mx-auto mt-10 max-w-2xl">
              <SearchBar />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-bold">{t.howItWorks}</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.text} className="rounded-[var(--radius)] border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-bold text-ink-foreground">{i + 1}</span>
                  <s.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <p className="mt-3 font-medium">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="winkels" className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-bold">{t.demoShops}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.shops.map((shop) => (
              <Link
                key={shop.id}
                to="/s/$slug"
                params={{ slug: shop.slug }}
                className="group overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-soft"
              >
                {collectionAssets[shop.slug] && <img src={collectionAssets[shop.slug]} alt={shop.niche ?? shop.name} className="h-40 w-full object-cover" loading="lazy" width={400} height={240}/>}
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-4"><ShopLogo name={shop.name} logoUrl={shop.logo_url} logoSvg={shop.logo_svg} variants={shop.logo_variants} color={shop.primary_color} className="h-14 w-14" />
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold group-hover:underline">{shop.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{shop.slogan}</p>
                  <p className="mt-1 text-xs font-medium" style={{ color: shop.primary_color }}>{shop.niche}</p>
                </div></div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
