import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { sendSupport } from "@/lib/public.functions";
import { useLang } from "@/lib/i18n";

const FAQ = [
  ["Is WINSCHOON echt gratis?", "Ja. Een winkel openen, producten toevoegen, apps aanzetten en hulp krijgen kost niets. Er zijn geen betaalde abonnementen."],
  ["Hoe maak ik een winkel?", "Maak een account, klik op 'Nieuwe winkel', kies naam, niche, taal en kleuren. De AI maakt je logo, slogan, menu en eerste 10 producten. Daarna pas je alles aan in je dashboard."],
  ["Hoe krijg ik betaald?", "Klanten plaatsen een bestelling; jij ziet die onder Bestellingen en spreekt de betaling met de klant af (bijvoorbeeld een betaalverzoek). Zet de status daarna op 'betaald'."],
  ["Mag ik elke winkelnaam gebruiken?", "Controleer altijd of een naam niet al als merk is geregistreerd. In de wizard staan directe links naar het merkenregister van BOIP (Benelux) en EUIPO (EU)."],
  ["Heb ik een KvK-inschrijving nodig?", "Verkoop je regelmatig met winstoogmerk, dan moet je je meestal inschrijven bij de KvK. Kijk op kvk.nl voor jouw situatie."],
  ["Wat zijn affiliate-producten?", "Producten van een partner die je met een partnerlink aanbiedt. Ze krijgen altijd het label 'Advertentie - via partnerlink', zoals de wet vraagt."],
  ["Hoe werken QR/NFC-links?", "Zet de app 'Korte links' aan en maak voor een product een code. Het adres /k/jouwcode stuurt bezoekers direct naar het product. Print de QR-code of zet hem op een NFC-sticker."],
  ["Hoe importeer ik producten?", "Zet de app 'CSV-import' aan en upload een bestand met kolommen naam, beschrijving, prijs, categorie en eventueel afbeelding (https-link)."],
] as const;

export const Route = createFileRoute("/hulp")({
  head: () => ({
    meta: [
      { title: "Hulp & veelgestelde vragen - WINSCHOON" },
      { name: "description", content: "Gratis hulp bij je Winschoon-webshop: veelgestelde vragen, contact en juridische sjablonen." },
      { property: "og:title", content: "Hulp - WINSCHOON" },
      { property: "og:description", content: "Gratis hulp bij je Winschoon-webshop." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  const { t } = useLang();
  const send = useServerFn(sendSupport);
  const [sent, setSent] = useState(false);
  const mut = useMutation({ mutationFn: send, onSuccess: (r) => r.ok && setSent(true) });
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-4xl font-bold">{t.helpTitle}</h1>
        <Accordion type="single" collapsible className="mt-8">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-start">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-10 rounded-[var(--radius)] border border-border bg-card p-5">
          <h2 className="text-xl font-bold">{t.templates}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Retourbeleid, algemene voorwaarden en privacyverklaring volgens Nederlands recht.</p>
          <Link to="/hulp/sjablonen" className="mt-3 inline-block font-semibold text-primary hover:underline">Bekijk sjablonen →</Link>
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.contactUs}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Of mail naar <a className="underline" href="mailto:shop@winschoon.com">shop@winschoon.com</a></p>
          {sent ? (
            <p role="status" className="mt-4 rounded-[var(--radius)] bg-accent p-4 text-accent-foreground">{t.sent}</p>
          ) : (
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                mut.mutate({ data: { name: String(f.get("name") ?? ""), email: String(f.get("email") ?? ""), message: String(f.get("message") ?? ""), website: String(f.get("website") ?? "") } });
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label htmlFor="h-name">{t.name}</Label><Input id="h-name" name="name" required maxLength={120} /></div>
                <div><Label htmlFor="h-email">{t.email}</Label><Input id="h-email" name="email" type="email" required /></div>
              </div>
              <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}><label htmlFor="h-web">Website</label><input id="h-web" name="website" tabIndex={-1} autoComplete="off" /></div>
              <div><Label htmlFor="h-msg">{t.message}</Label><Textarea id="h-msg" name="message" rows={5} required maxLength={5000} /></div>
              <Button type="submit" disabled={mut.isPending}>{t.send}</Button>
              {mut.data?.ok === false && <p className="text-sm text-destructive">Versturen mislukt.</p>}
            </form>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
