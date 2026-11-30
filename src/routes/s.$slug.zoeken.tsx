import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/shop/ProductCard";
import { NetworkResults } from "@/components/shop/NetworkResults";
import { networkQuery, shopQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";
import { useProductTranslations } from "@/lib/use-product-translations";

export const Route = createFileRoute("/s/$slug/zoeken")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"] : "" }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: async ({context,deps,params}) => { const shop=await context.queryClient.ensureQueryData(shopQuery(params.slug)); await context.queryClient.ensureQueryData(networkQuery(deps.q)); return shop.shop; },
  head: ({loaderData}) => loaderData ? shopHead(loaderData,"Zoeken","/zoeken") : {meta:[{title:"Shop search unavailable"},{name:"robots",content:"noindex"}]},
  component: ShopSearch,
});

function ShopSearch() {
  const { slug } = Route.useParams();
  const { q } = Route.useSearch();
  const { t } = useLang();
  const { data: shopData } = useSuspenseQuery(shopQuery(slug));
  const { data } = useSuspenseQuery(networkQuery(q));
  const needle = q.toLowerCase();
  const own = shopData.products.filter((p) => `${p.name} ${p.description ?? ""} ${p.category ?? ""}`.toLowerCase().includes(needle));
  const translate = useProductTranslations(own);
  const others = data.hits.filter((h) => h.shop_id !== shopData.shop.id);
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold">{t.inThisShop}: “{q}”</h1>
      {own.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{t.noResults}</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {own.map((p) => <ProductCard key={p.id} product={translate(p)} shopSlug={slug} color={shopData.shop.primary_color} />)}
        </div>
      )}
      <NetworkResults hits={others} shops={[]} library={data.library} librarySlug={slug} title={t.fromNetwork} />
    </main>
  );
}
