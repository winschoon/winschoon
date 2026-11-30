import { Link } from "@tanstack/react-router";
import { ProductCard } from "./ProductCard";
import { ShopLogo } from "./ShopLogo";
import { useLang } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { libraryPrice } from "@/lib/library";
import type { LibraryHit, NetworkHit, PublicShop } from "@/lib/public.functions";
import { useProductTranslations } from "@/lib/use-product-translations";

export function NetworkResults({ hits, shops, title, library = [], librarySlug = "weekvonkje" }: { hits: NetworkHit[]; shops: PublicShop[]; title: string; library?: LibraryHit[]; librarySlug?: string }) {
  const { t } = useLang();
  const translate = useProductTranslations(hits);
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{title}</h2>
      {shops.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {shops.map((s) => (
            <Link key={s.id} to="/s/$slug" params={{ slug: s.slug }} className="inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pe-3 ps-1 text-sm">
              <ShopLogo name={s.name} logoUrl={s.logo_url} logoSvg={s.logo_svg} variants={s.logo_variants} color={s.primary_color} className="h-7 w-7" />
              {s.name}
            </Link>
          ))}
        </div>
      )}
      {library.length > 0 && <div className="mt-6"><h3 className="font-bold">Bibliotheek</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{library.map((b) => <Link key={b.id} to="/s/$slug/bibliotheek/$handle" params={{ slug: librarySlug, handle: b.handle }} className="rounded-lg border border-border bg-card p-3 hover:bg-secondary"><span className="block font-semibold">{b.title}</span><span className="text-sm text-muted-foreground">{formatPrice(libraryPrice(b.original_price))}</span></Link>)}</div></div>}
      {hits.length === 0 && library.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t.noResults}</p>
      ) : hits.length === 0 ? null : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {hits.map((p) => (
            <ProductCard key={p.id} product={translate(p)} shopSlug={p.shop.slug} color={p.shop.primary_color} shopName={p.shop.name} />
          ))}
        </div>
      )}
    </section>
  );
}
