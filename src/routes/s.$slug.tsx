import { createFileRoute, Link, Outlet, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SearchBar } from "@/components/site/SearchBar";
import { LangSwitcher } from "@/components/site/LangSwitcher";
import { ShopLogo } from "@/components/shop/ShopLogo";
import { shopQuery } from "@/lib/queries";
import { ShopTracker } from "@/components/shop/ShopTracker";
import { ShopAnalytics } from "@/components/shop/ShopAnalytics";
import { useLang } from "@/lib/i18n";
import { ShopEditorProvider, Editable } from "@/components/shop/ShopEditor";
import { BrandLogo } from '@/components/site/BrandLogo';
import { logoPack } from '@/lib/logo';
import { ShopAppInstall } from '@/components/shop/ShopAppInstall';

export const Route = createFileRoute("/s/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(shopQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Winkel - WINSCHOON" }, { name: "robots", content: "noindex" }] };
    const s = loaderData.shop;
    const desc = s.slogan ?? `${s.name} op WINSCHOON`;
    return {
      meta: [
        { title: `${s.name} - ${desc}` },
        { name: "description", content: s.about ?? desc },
        { property: "og:title", content: s.name },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "theme-color", content: s.primary_color },
      ],
    };
  },
  component: ShopLayout,
  notFoundComponent: ShopNotFound,
  errorComponent: ShopError,
});

function ShopNotFound() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">{t.notFound}</h1>
      <Link to="/" className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground">WINSCHOON</Link>
    </div>
  );
}

function ShopError({ error }: ErrorComponentProps) {
  return <div className="p-10 text-center text-muted-foreground">{error instanceof Error ? error.message : "Er ging iets mis."}</div>;
}

function ShopLayout() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(shopQuery(slug));
  const { shop, pages } = data;
  return (
    <ShopEditorProvider shop={shop}><div
      className={`shop-theme-${shop.theme} shop-signature min-h-screen bg-background text-foreground`}
      data-shop={shop.slug}
      style={{ ["--shop-primary" as string]: shop.primary_color, ["--shop-accent" as string]: shop.accent_color }}
    >
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:flex sm:justify-between">
          <Link to="/s/$slug" params={{ slug }} className="flex min-w-0 items-center gap-3">
            <Editable target={{ kind: "logo" }} label="Logo aanpassen"><ShopLogo name={shop.name} logoUrl={shop.logo_url} logoSvg={shop.logo_svg} variants={shop.logo_variants} wordmark color={shop.primary_color} className="h-14 w-52 max-w-full sm:w-64" /></Editable>
            {!logoPack(shop.logo_variants) && <span className="truncate font-display text-xl font-bold">{shop.name}</span>}
          </Link>
          <div className="hidden max-w-md flex-1 sm:block"><SearchBar shop={slug} size="sm" /></div>
          <LangSwitcher />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-3 sm:hidden"><SearchBar shop={slug} size="sm" /></div>
        <Editable target={{ kind: "menu" }} label="Menu aanpassen" className="mx-auto max-w-6xl">{(
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
            {shop.menu.map((m) => (
              <Link key={m} to="/s/$slug" params={{ slug }} search={{ cat: m }} className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary" activeProps={{ className: "bg-secondary" }}>
                {m}
              </Link>
            ))}
            <a href="#bibliotheek" className="shrink-0 rounded-full px-3 py-1 hover:bg-secondary">Bibliotheek</a>
          </nav>
        )}</Editable>
      </header>
      <ShopAppInstall shop={shop} />
      <ShopTracker shopId={shop.id} />
      <ShopAnalytics shopId={shop.id} />
      <Outlet />
      <footer className="mt-16 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground">
          <div className="flex flex-wrap gap-4">
            {pages.map((p) => (
              <Link key={p.slug} to="/s/$slug/pagina/$page" params={{ slug, page: p.slug }} className="hover:underline">{p.title}</Link>
            ))}
            {shop.contact_email && <a href={`mailto:${shop.contact_email}`} className="hover:underline">{shop.contact_email}</a>}
          </div>
          <Link to="/" className="flex items-center gap-2 text-xs hover:underline"><span>Onderdeel van Winschoon</span><BrandLogo symbol className="h-7 w-7" /></Link>
        </div>
      </footer>
    </div></ShopEditorProvider>
  );
}
