import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { GiftFinder } from "@/components/site/GiftFinder";
import { giftsQuery } from "@/lib/gifts-queries";
import { GIFT_FAQ, parseGiftSearch, type GiftSearch } from "@/lib/gifts";

const URL_ = "https://webshop.winschoon.com/cadeauzoeker";
const TITLE = "Gratis cadeauzoeker: vind snel een cadeau - WINSCHOON";
const DESC = "Kies voor wie, waar die persoon van houdt en je budget. De gratis cadeauzoeker toont direct passende cadeaus uit alle Winschoon-winkels, met gratis verzending in NL.";

export const Route = createFileRoute("/cadeauzoeker")({
  validateSearch: (s: Partial<Record<keyof GiftSearch, string>>): GiftSearch => parseGiftSearch(s),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(giftsQuery(deps)),
  head: () => ({
    links: [{ rel: "canonical", href: URL_ }],
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL_ },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Winschoon Cadeauzoeker",
          url: URL_,
          applicationCategory: "LifestyleApplication",
          operatingSystem: "Web",
          inLanguage: "nl",
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
          description: DESC,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: GIFT_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      },
    ],
  }),
  component: GiftPage,
});

function GiftPage() {
  const search = Route.useSearch();
  const { hits } = Route.useLoaderData();
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <GiftFinder search={search} hits={hits} faq={GIFT_FAQ} />
      <SiteFooter />
    </div>
  );
}
