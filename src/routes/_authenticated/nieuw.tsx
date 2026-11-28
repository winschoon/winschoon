import { pageMeta } from "@/lib/metadata";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, ExternalLink, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkSlug, createShopWithAI } from "@/lib/owner.functions";
import { slugify } from "@/lib/format";
import { LANGS, useLang, type Lang } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/nieuw")({
  head: () => pageMeta("Nieuwe AI-webshop - WINSCHOON","Maak een nieuwe winkel met AI."),
  component: Wizard,
});

type Theme = "modern" | "warm" | "minimal" | "bold";
const THEMES: { key: Theme; label: string; desc: string }[] = [
  { key: "modern", label: "Modern", desc: "Helder, fris en afgerond" },
  { key: "warm", label: "Warm", desc: "Zacht, natuurlijk en uitnodigend" },
  { key: "minimal", label: "Minimal", desc: "Rustig en strak" },
  { key: "bold", label: "Bold", desc: "Groot, sterk en opvallend" },
];
const PALETTES = [
  ["#e85d3f", "#2f2a4a"],
  ["#3f7d6e", "#1f2b28"],
  ["#2f6fd1", "#121c2e"],
  ["#b8862f", "#1d3b4f"],
  ["#e0457b", "#2b1f3a"],
] as const;

function Wizard() {
  const { t, lang } = useLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const make = useServerFn(createShopWithAI);
  const check = useServerFn(checkSlug);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [niche, setNiche] = useState("");
  const [language, setLanguage] = useState<Lang>(lang);
  const [theme, setTheme] = useState<Theme>("modern");
  const [primary, setPrimary] = useState("#e85d3f");
  const [accent, setAccent] = useState("#2f2a4a");
  const [verification, setVerification] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [step, setStep] = useState(1);
  const [busyCheck, setBusyCheck] = useState(false);

  const mut = useMutation({
    mutationFn: make,
    onSuccess: (r) => {
      if (!r.ok) { toast.error(r.error); return; }
      qc.invalidateQueries({ queryKey: ["my-shops"] });
      qc.invalidateQueries({ queryKey: ["home"] });
      nav({ to: "/beheer/$shopId", params: { shopId: r.shopId }, search: { tab: "studio" } });
    },
  });
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-bold">{t.newShop}</h1>
        <div className="mt-5 flex gap-2 text-sm font-semibold">
          {[1, 2].map((n) => <Button variant="ghost" key={n} type="button" onClick={() => setStep(n)} className={`flex-1 rounded-full px-3 py-2 ${step === n ? "bg-ink text-ink-foreground" : "bg-secondary"}`}>{n === 1 ? "1. Jouw winkel" : "2. Uiterlijk & AI"}</Button>)}
        </div>
        <form
          className="mt-6 space-y-5 rounded-[var(--radius)] border border-border bg-card p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (step === 1) {
              setBusyCheck(true);
              const r = await check({ data: { slug: slug || name } });
              setBusyCheck(false);
              setSlug(r.slug); setChecked(r.available);
              if (!r.available) { toast.error("Dit webadres is niet beschikbaar"); return; }
              setStep(2);
            } else {
              mut.mutate({ data: { name, slug: slug || slugify(name), niche, language, theme, primary, accent, googleVerification: verification, contactEmail } });
            }
          }}
        >
          {mut.isPending ? (
            <div role="status" className="py-12 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
              <h2 className="mt-4 text-xl font-bold">AI bouwt jouw winkel…</h2>
              <p className="mt-2 text-sm text-muted-foreground">Logo, slogan, menu, 10 producten, SEO en alle winkelpagina’s</p>
            </div>
          ) : step === 1 ? (
            <>
              <div><Label htmlFor="w-name">Winkelnaam</Label><Input id="w-name" value={name} onChange={(e) => { setName(e.target.value); setSlug(slugify(e.target.value)); setChecked(null); }} required minLength={2} maxLength={60} placeholder="Bijvoorbeeld: Weekvonkje" /></div>
              <div>
                <Label htmlFor="w-slug">Webadres</Label>
                <div className="flex items-center gap-1"><span className="shrink-0 text-sm text-muted-foreground">/s/</span><Input id="w-slug" value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); setChecked(null); }} required minLength={2} /></div>
                <Button className="mt-2" type="button" variant="outline" size="sm" disabled={busyCheck || name.length < 2} onClick={async () => {
                  setBusyCheck(true);
                  const r = await check({ data: { slug: slug || name } });
                  setBusyCheck(false); setChecked(r.available); setSlug(r.slug);
                }}>{busyCheck ? "Controleren…" : "Controleer naam"}</Button>
                {checked !== null && <p className={`mt-2 text-sm ${checked ? "text-primary" : "text-destructive"}`}>{checked ? `✓ Beschikbaar: ${slug}.winschoon.com en /s/${slug}` : "Niet beschikbaar"}</p>}
                <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                  <a href="https://www.boip.int/nl/merkenregister" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">BOIP merkenregister <ExternalLink className="h-3 w-3" /></a>
                  <a href="https://euipo.europa.eu/eSearch/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">EUIPO merkzoeker <ExternalLink className="h-3 w-3" /></a>
                </div>
              </div>
              <div><Label htmlFor="w-niche">Niche / wat verkoop je?</Label><Input id="w-niche" value={niche} onChange={(e) => setNiche(e.target.value)} required minLength={2} maxLength={120} placeholder="Bijvoorbeeld: planners en printables" /></div>
              <div><Label htmlFor="w-lang">{t.language}</Label><select id="w-lang" value={language} onChange={(e) => setLanguage(e.target.value as Lang)} className="mt-1 w-full rounded-md border border-input bg-card px-3 py-2">{LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
              <Button className="w-full" type="submit" disabled={busyCheck}>Verder →</Button>
            </>
          ) : (
            <>
              <div>
                <Label>Thema</Label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {THEMES.map((th) => <Button variant="ghost" key={th.key} type="button" onClick={() => setTheme(th.key)} className={`rounded-lg border p-3 text-start ${theme === th.key ? "border-primary bg-primary/5" : "border-border"}`}><span className="flex items-center justify-between font-bold">{th.label}{theme === th.key && <Check className="h-4 w-4 text-primary" />}</span><span className="mt-1 block text-xs text-muted-foreground">{th.desc}</span></Button>)}
                </div>
              </div>
              <div>
                <Label>Kleuren</Label>
                <div className="mt-2 flex gap-2">
                  {PALETTES.map(([p, a]) => <Button variant="ghost" key={p} type="button" aria-label={`Kleuren ${p} en ${a}`} onClick={() => { setPrimary(p); setAccent(a); }} className={`flex h-10 w-16 overflow-hidden rounded-lg border-2 ${primary === p && accent === a ? "border-foreground" : "border-transparent"}`}><span className="h-full w-1/2" style={{ background: p }} /><span className="h-full w-1/2" style={{ background: a }} /></Button>)}
                </div>
                <div className="mt-3 flex gap-4"><label className="flex items-center gap-2 text-sm">Primair <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="h-8 w-10 rounded" /></label><label className="flex items-center gap-2 text-sm">Accent <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-8 w-10 rounded" /></label></div>
              </div>
              <div><Label htmlFor="w-email">Contact e-mail</Label><Input id="w-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="jij@voorbeeld.nl" /></div>
              <div><Label htmlFor="w-google">Google Search Console-verificatiecode (optioneel)</Label><Input id="w-google" value={verification} onChange={(e) => setVerification(e.target.value.trim())} maxLength={200} placeholder="Alleen de code uit content=&quot;…&quot;" /></div>
              <p className="text-sm text-muted-foreground">In één klik: webadres, SEO, sitemap, verificatieveld, juridische pagina’s, betaalpagina en hulppagina.</p>
              <Button className="w-full gap-2" type="submit"><Sparkles className="h-4 w-4" />Maak mijn winkel met AI</Button>
              {mut.isError && <p className="text-sm text-destructive">Er ging iets mis. Probeer opnieuw.</p>}
            </>
          )}
        </form>
      </main>
    </div>
  );
}
