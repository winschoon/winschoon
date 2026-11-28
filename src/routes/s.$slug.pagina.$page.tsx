import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { pageQuery, shopQuery } from "@/lib/queries";

export const Route = createFileRoute("/s/$slug/pagina/$page")({
  loader: async ({ context, params }) => {
    const { shop } = await context.queryClient.ensureQueryData(shopQuery(params.slug));
    const page = await context.queryClient.ensureQueryData(pageQuery(shop.id, params.page));
    return { title: page.title, shopName: shop.name, shopId: shop.id, shop, pageSlug: page.slug };
  },
  head: ({loaderData}) => loaderData ? shopHead(loaderData.shop,loaderData.title,`/pagina/${loaderData.pageSlug}`) : {meta:[{title:'Page unavailable'},{name:'robots',content:'noindex'}]},
  notFoundComponent: () => <p className="p-10 text-center">Pagina niet gevonden.</p>,
  errorComponent: () => <p className="p-10 text-center">Er ging iets mis.</p>,
  component: PageView,
});

function PageView() {
  const { page } = Route.useParams();
  const { shopId } = Route.useLoaderData();
  const { data } = useSuspenseQuery(pageQuery(shopId, page));
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">{data.title}</h1>
      <div className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">{data.body}</div>
    </main>
  );
}
