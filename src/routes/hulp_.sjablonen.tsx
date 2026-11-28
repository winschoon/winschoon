import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEGAL_TEMPLATES } from "@/lib/legal-templates";

export const Route = createFileRoute("/hulp_/sjablonen")({
  head: () => ({
    meta: [
      { title: "Gratis juridische sjablonen voor je webshop - WINSCHOON" },
      { name: "description", content: "Retourbeleid, algemene voorwaarden en privacyverklaring volgens Nederlands recht, gratis te gebruiken." },
      { property: "og:title", content: "Juridische sjablonen - WINSCHOON" },
      { property: "og:description", content: "Retourbeleid, voorwaarden en privacy volgens Nederlands recht." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Templates,
});

function Templates() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-4xl font-bold">Juridische sjablonen</h1>
        <p className="mt-3 text-muted-foreground">
          Startpunten volgens Nederlands recht. Pas ze aan op jouw winkel; dit is geen juridisch advies. In je dashboard voeg je ze met één klik toe als pagina.
        </p>
        <Tabs defaultValue={LEGAL_TEMPLATES[0]?.slug} className="mt-8">
          <TabsList className="flex-wrap">
            {LEGAL_TEMPLATES.map((tpl) => <TabsTrigger key={tpl.slug} value={tpl.slug}>{tpl.title}</TabsTrigger>)}
          </TabsList>
          {LEGAL_TEMPLATES.map((tpl) => {
            const text = tpl.body("[Winkelnaam]", "[jouw@email.nl]");
            return (
              <TabsContent key={tpl.slug} value={tpl.slug}>
                <pre className="mt-4 whitespace-pre-wrap rounded-[var(--radius)] border border-border bg-card p-5 font-sans text-sm leading-relaxed">{text}</pre>
                <Button className="mt-3" variant="outline" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success("Gekopieerd"))}>Kopiëren</Button>
              </TabsContent>
            );
          })}
        </Tabs>
      </main>
      <SiteFooter />
    </div>
  );
}
