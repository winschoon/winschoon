import { Link } from "@tanstack/react-router";
import { ProductCard } from "./ProductCard";
import { ShopLogo } from "./ShopLogo";
import { useLang } from "@/lib/i18n";
import type { NetworkHit, PublicShop } from "@/lib/public.functions";

export function NetworkResults({ hits, shops, title }: { hits: NetworkHit[]; shops: PublicShop[]; title: string }) {
  const { t } = useLang();
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{title}</h2>
      {shops.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {shops.map((s) => (
            <Link key={s.id} to="/s/$slug" params={{ slug: s.slug }} className="inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pe-3 ps-1 text-sm">
              <ShopLogo name={s.name} logoUrl={s.logo_url} logoSvg={s.logo_svg} color={s.primary_color} className="h-7 w-7" />
              {s.name}
            </Link>
          ))}
        </div>
      )}
      {hits.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t.noResults}</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {hits.map((p) => (
            <ProductCard key={p.id} product={p} shopSlug={p.shop.slug} color={p.shop.primary_color} shopName={p.shop.name} />
          ))}
        </div>
      )}
    </section>
  );
}
