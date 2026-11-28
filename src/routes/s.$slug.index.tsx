import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/shop/ProductCard";
import { shopQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/s/$slug/")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => (typeof s["cat"] === "string" ? { cat: s["cat"] } : {}),
  loader: ({context,params}) => context.queryClient.ensureQueryData(shopQuery(params.slug)),
  head: ({loaderData}) => loaderData ? shopHead(loaderData.shop, loaderData.shop.name) : ({meta:[{title:"Shop unavailable"},{name:"robots",content:"noindex"}]}),
  component: ShopHome,
});

function ShopHome() {
  const { slug } = Route.useParams();
  const { cat } = Route.useSearch();
  const { t } = useLang();
  const { data } = useSuspenseQuery(shopQuery(slug));
  const { shop, products } = data;
  const list = cat ? products.filter((p) => p.category === cat) : products;
  return (
    <main>
      <section className="shop-hero">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: shop.theme === "bold" ? undefined : shop.primary_color }}>{shop.niche}</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">{shop.name}</h1>
          {(shop.slogan || shop.about) && <p className="mt-4 max-w-2xl text-lg opacity-80">{shop.slogan || shop.about}</p>}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold">{cat ?? t.products}</h2>
        {list.length === 0 ? (
          <p className="mt-6 text-muted-foreground">{t.noResults}</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} shopSlug={slug} color={shop.primary_color} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
