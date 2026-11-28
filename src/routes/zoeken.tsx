import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SearchBar } from "@/components/site/SearchBar";
import { NetworkResults } from "@/components/shop/NetworkResults";
import { networkQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";


export const Route = createFileRoute("/zoeken")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"] : "" }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(networkQuery(deps.q)),
  head: () => ({
    meta: [
      { title: "Zoeken in alle winkels - WINSCHOON" },
      { name: "description", content: "Zoek producten in alle Winschoon-winkels tegelijk." },
      { property: "og:title", content: "Zoeken in alle winkels - WINSCHOON" },
      { property: "og:description", content: "Zoek producten in alle Winschoon-winkels tegelijk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { t } = useLang();
  const { data } = useSuspenseQuery(networkQuery(q));
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-bold">{t.search}</h1>
        <div className="mt-4 max-w-2xl"><SearchBar key={q} initial={q} /></div>
        {q && <NetworkResults hits={data.hits} shops={data.shops} library={data.library} title={`${t.results}: “${q}”`} />}
      </main>
      <SiteFooter />
    </div>
  );
}
