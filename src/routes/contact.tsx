import { createFileRoute } from "@tanstack/react-router";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const WA = "https://wa.me/31687261150?text=" + encodeURIComponent("Hallo Winschoon, ik heb een vraag over mijn bestelling: ");

const FAQ = [
  ["Wanneer komt mijn pakket?", "Fysieke producten worden rechtstreeks door onze leverancier verzonden. Bij elk product staat de verwachte levertijd; meestal is dat 12 tot 20 werkdagen. Verzenden binnen Nederland is gratis, de kosten zitten al in de prijs."],
  ["Hoe krijg ik mijn digitale product?", "Na je betaling krijg je direct een downloadlink voor je PDF. Lukt de download niet? Stuur ons je bestelnummer, dan helpen we je snel."],
  ["Hoe betaal ik?", "Je betaalt veilig via Stripe. Wij zien en bewaren je betaalgegevens niet."],
  ["Kan ik iets terugsturen?", "Ja. Je hebt 14 dagen bedenktijd na ontvangst. Meld het via e-mail of WhatsApp; de kosten van het terugsturen zijn voor jou. Je krijgt het volledige aankoopbedrag terug. Digitale producten die direct geleverd zijn kun je niet herroepen. Lees het retourbeleid onderaan elke winkel."],
  ["Mijn product is kapot of klopt niet.", "Wat vervelend. Stuur ons binnen 14 dagen een foto en je bestelnummer. We lossen het op met een vervanging of terugbetaling."],
] as const;

export const Route = createFileRoute("/contact")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://webshop.winschoon.com/contact" }],
    meta: [
      { title: "Contact en klantenservice - WINSCHOON" },
      { name: "description", content: "Vragen over je bestelling bij een Winschoon-winkel? Mail shop@winschoon.com, app via WhatsApp of bel 06 87261150. Levertijd, retour en downloads." },
      { property: "og:title", content: "Contact en klantenservice - WINSCHOON" },
      { property: "og:description", content: "Hulp bij je bestelling: e-mail, WhatsApp en telefoon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Winschoon",
        url: "https://webshop.winschoon.com/",
        email: "shop@winschoon.com",
        identifier: { "@type": "PropertyValue", propertyID: "KvK", value: "97879665" },
        contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", email: "shop@winschoon.com", telephone: "+31-6-87261150", areaServed: "NL", availableLanguage: ["nl", "en"] }],
      }),
    }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const card = "flex items-center gap-3 rounded-[var(--radius)] border border-border bg-card p-4 hover:bg-muted";
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-4xl font-bold">Contact en klantenservice</h1>
        <p className="mt-3 text-muted-foreground">Heb je een vraag over een bestelling bij een van onze winkels? We helpen je graag. We antwoorden zo snel mogelijk.</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <a className={card} href="mailto:shop@winschoon.com"><Mail aria-hidden /><span><strong>E-mail</strong><br /><span className="text-sm">shop@winschoon.com</span></span></a>
          <a className={card} href={WA} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden /><span><strong>WhatsApp</strong><br /><span className="text-sm">06 87261150</span></span></a>
          <a className={card} href="tel:+31687261150"><Phone aria-hidden /><span><strong>Bellen</strong><br /><span className="text-sm">06 87261150</span></span></a>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Zet je bestelnummer in je bericht, dan kunnen we sneller helpen.</p>
        <p className="mt-2 text-sm text-muted-foreground">Winschoon · ingeschreven bij de KvK onder nummer 97879665.</p>
        <h2 className="mt-10 text-2xl font-bold">Veelgestelde vragen</h2>
        <Accordion type="single" collapsible className="mt-4">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-start">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </main>
      <SiteFooter />
    </div>
  );
}
