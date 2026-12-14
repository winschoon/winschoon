import { Link, useRouterState } from "@tanstack/react-router";
import { Gift, Truck, Download, Loader2 } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GIFT_BUDGET, GIFT_INTEREST, GIFT_KIND, GIFT_WHO, type GiftSearch } from "@/lib/gifts";
import type { NetworkHit } from "@/lib/public.functions";

type Option = { value: string; label: string };

function ChoiceRow({ title, name, options, value, search }: { title: string; name: keyof GiftSearch; options: Option[]; value: string; search: GiftSearch }) {
  return (
    <fieldset className="mt-6">
      <legend className="font-semibold">{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Link
              key={o.value}
              to="/cadeauzoeker"
              search={{ ...search, [name]: o.value }}
              replace
              resetScroll={false}
              aria-pressed={active}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"}`}
            >
              {o.label}
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
}

const opts = <T extends Record<string, { label: string } | string>>(o: T): Option[] =>
  Object.entries(o).map(([value, v]) => ({ value, label: typeof v === "string" ? v : v.label }));

export function GiftFinder({ search, hits, faq }: { search: GiftSearch; hits: NetworkHit[]; faq: readonly (readonly [string, string])[] }) {
  const isFetching = useRouterState({ select: (s) => s.status === "pending" });
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center gap-3">
        <Gift aria-hidden className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold sm:text-4xl">Gratis cadeauzoeker</h1>
      </div>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Geen idee wat je moet geven? Kies voor wie het is, waar die persoon van houdt en wat je wilt uitgeven. Je ziet direct passende cadeaus uit al onze winkels.
      </p>
      <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><Truck aria-hidden className="h-4 w-4" /> Gratis verzending in NL</span>
        <span className="inline-flex items-center gap-1.5"><Download aria-hidden className="h-4 w-4" /> Digitale cadeaus direct in je mail</span>
      </div>

      <div className="mt-4 rounded-[var(--radius)] border border-border bg-card px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
        <ChoiceRow title="1. Voor wie is het cadeau?" name="voor" options={opts(GIFT_WHO)} value={search.voor} search={search} />
        <ChoiceRow title="2. Waar houdt die persoon van?" name="interesse" options={opts(GIFT_INTEREST)} value={search.interesse} search={search} />
        <ChoiceRow title="3. Wat is je budget?" name="budget" options={opts(GIFT_BUDGET)} value={search.budget} search={search} />
        <ChoiceRow title="4. Hoe wil je het geven?" name="soort" options={opts(GIFT_KIND)} value={search.soort} search={search} />
      </div>

      <section className="mt-10" aria-live="polite">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          {hits.length > 0 ? `${hits.length} cadeau-ideeën voor jou` : "Cadeau-ideeën"}
          {isFetching && <Loader2 aria-label="Laden" className="h-5 w-5 animate-spin text-muted-foreground" />}
        </h2>
        {hits.length === 0 ? (
          <p className="mt-4 text-muted-foreground">
            Hier vonden we niets bij. Probeer een ander budget of kies <strong>Verras me</strong>. Of{" "}
            <Link to="/zoeken" search={{ q: "" }} className="underline">zoek zelf in alle winkels</Link>.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {hits.map((p) => (
              <ProductCard key={p.id} product={p} shopSlug={p.shop.slug} color={p.shop.primary_color} shopName={p.shop.name} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 rounded-[var(--radius)] border border-border bg-secondary/40 p-6">
        <h2 className="text-xl font-bold">Zelf cadeaus verkopen?</h2>
        <p className="mt-2 text-muted-foreground">
          Start je eigen webshop op het Winschoon-platform en kom ook in de cadeauzoeker. Je winkel staat binnen een paar minuten online.
        </p>
        <Link to="/start" className="mt-4 inline-block rounded-[var(--radius)] bg-primary px-5 py-2 font-medium text-primary-foreground hover:opacity-90">
          Begin je eigen winkel
        </Link>
      </section>

      <h2 className="mt-12 text-2xl font-bold">Veelgestelde vragen</h2>
      <Accordion type="single" collapsible className="mt-4 max-w-3xl">
        {faq.map(([q, a]) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="text-start">{q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </main>
  );
}
