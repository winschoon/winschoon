import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/shop/ProductCard";
import { shopQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";
import { Editable } from "@/components/shop/ShopEditor";
import { LibrarySection } from "@/components/shop/LibrarySection";
import { NewsletterBlock } from "@/components/shop/ShopGrowth";
import { libraryQuery } from "@/lib/library-queries";

export const Route = createFileRoute("/s/$slug/")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => (typeof s["cat"] === "string" ? { cat: s["cat"] } : {}),
  loader: async ({context,params}) => { const [shop] = await Promise.all([context.queryClient.ensureQueryData(shopQuery(params.slug)), context.queryClient.ensureQueryData(libraryQuery)]); return shop; },
  errorComponent: () => <p className="p-10 text-center">De winkel kon niet laden.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Winkel niet gevonden.</p>,
  head: ({loaderData}) => loaderData ? shopHead(loaderData.shop, loaderData.shop.name) : ({meta:[{title:"Shop unavailable"},{name:"robots",content:"noindex"}]}),
  component: ShopHome,
});

function ShopHome() {
  const { slug } = Route.useParams();
  const { cat } = Route.useSearch();
  const { t } = useLang();
  const { data } = useSuspenseQuery(shopQuery(slug));
  const { shop, products } = data;
  const { data: library } = useSuspenseQuery(libraryQuery);
  const list = cat ? products.filter((p) => p.category === cat) : products;
  return (
    <main>
      <Editable target={{ kind: "banner" }} label="Banner aanpassen"><section className="shop-hero relative overflow-hidden">
        {shop.banner_url && <img src={shop.banner_url} alt="" width={1600} height={600} className="absolute inset-0 h-full w-full object-cover opacity-25" />}
        <Editable target={{ kind: "text" }} label="Teksten aanpassen" className="relative mx-auto max-w-6xl"><div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: shop.theme === "bold" ? undefined : shop.primary_color }}>{shop.niche}</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">{shop.name}</h1>
          {(shop.slogan || shop.about) && <p className="mt-4 max-w-2xl text-lg opacity-80">{shop.slogan || shop.about}</p>}
        </div></Editable>
      </section></Editable>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold">{cat ?? t.products}</h2>
        {list.length === 0 ? (
          <p className="mt-6 text-muted-foreground">{t.noResults}</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <Editable key={p.id} target={{ kind: "product", product: p }} label={`${p.name} aanpassen`}><ProductCard product={p} shopSlug={slug} color={shop.primary_color} /></Editable>
            ))}
          </div>
        )}
      </section>
      <NewsletterBlock shopId={shop.id} slug={slug} />
      <LibrarySection products={library} slug={slug} />
    </main>
  );
}
