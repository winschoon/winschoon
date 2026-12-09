import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { shopQuery } from "@/lib/queries";
import { ShopHome } from "@/components/shop/ShopHome";
import { libraryQuery } from "@/lib/library-queries";

export const Route = createFileRoute("/s/$slug/")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => (typeof s["cat"] === "string" ? { cat: s["cat"] } : {}),
  loader: async ({context,params}) => { const [shop] = await Promise.all([context.queryClient.ensureQueryData(shopQuery(params.slug)), context.queryClient.ensureQueryData(libraryQuery)]); return shop; },
  errorComponent: () => <p className="p-10 text-center">De winkel kon niet laden.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Winkel niet gevonden.</p>,
  head: ({loaderData}) => {
    if (!loaderData) return {meta:[{title:"Shop unavailable"},{name:"robots",content:"noindex"}]};
    const sl=loaderData.shop.slogan?.split('·')[0]?.trim(); const identity=shopHead(loaderData.shop, sl && sl.length<=45 ? sl : loaderData.shop.name);
    const image=loaderData.shop.banner_url;
    return {...identity,meta:[...identity.meta,...(image?.startsWith('https://')?[{property:'og:image',content:image},{name:'twitter:image',content:image}]:[])]};
  },
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  const { cat } = Route.useSearch();
  return <ShopHome slug={slug} {...(cat ? {cat} : {})}/>;
}
