import { shopHead } from "@/lib/shop-identity";
import { createFileRoute } from "@tanstack/react-router";
import { GuidePage } from "@/components/shop/GuidePage";
import { faqSchema, faqJsonLd } from "@/lib/maintenance";
import { pageQuery, shopQuery } from "@/lib/queries";

export const Route = createFileRoute("/s/$slug/pagina/$page")({
  loader: async ({ context, params }) => {
    const { shop } = await context.queryClient.ensureQueryData(shopQuery(params.slug));
    const page = await context.queryClient.ensureQueryData(pageQuery(shop.id, params.page));
    return { title: page.title, shopName: shop.name, shopId: shop.id, shop, pageSlug: page.slug, page };
  },
  head: ({loaderData}) => {
    if (!loaderData) return {meta:[{title:'Pagina niet gevonden | WINSCHOON'},{name:'description',content:'Deze winkelpagina is niet beschikbaar.'},{property:'og:title',content:'WINSCHOON winkelpagina'},{property:'og:description',content:'Deze pagina is niet beschikbaar.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex'}]};
    const head=shopHead(loaderData.shop,loaderData.title,`/pagina/${loaderData.pageSlug}`,loaderData.page.seo_description||loaderData.page.body.slice(0,160));
    const faq=faqSchema.safeParse(loaderData.page.faq);
    return {...head,scripts:[...head.scripts,...(faq.success&&faq.data.length?[{type:'application/ld+json',children:JSON.stringify(faqJsonLd(faq.data)).replaceAll('<','\\u003c')}]:[])]};
  },
  notFoundComponent: () => <p className="p-10 text-center">Pagina niet gevonden.</p>,
  errorComponent: () => <p className="p-10 text-center">Er ging iets mis.</p>,
  component: PageView,
});

function PageView() {
  const { page, slug } = Route.useParams();
  const { shopId } = Route.useLoaderData();
  return <GuidePage slug={slug} page={page} shopId={shopId} />;
}
