import { pageMeta } from "@/lib/metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, ExternalLink, BarChart3, Megaphone, ShoppingBag } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ShopLogo } from "@/components/shop/ShopLogo";
import { SignOut } from "@/components/dashboard/SignOut";
import { myShopsQuery } from "@/lib/owner-queries";
import { useLang } from "@/lib/i18n";
import { TeamInvitations } from '@/components/dashboard/TeamInvitations';
import { OwnerChecklist } from '@/components/onboarding/OwnerChecklist';
import { useSessionUser } from '@/hooks/use-session';

export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myShopsQuery),
  head: () => pageMeta("Mijn winkels - WINSCHOON","Beheer je Winschoon-winkels."),
  component: Dashboard,
});

function Dashboard() {
  const { t, lang } = useLang();
  const labels = {
    nl: { results: 'Resultaten', marketing: 'Marketing', supplier: 'CJ-import' },
    en: { results: 'Results', marketing: 'Marketing', supplier: 'CJ import' },
    ps: { results: 'پایلې', marketing: 'بازارموندنه', supplier: 'د CJ واردات' },
    fa: { results: 'نتایج', marketing: 'بازاریابی', supplier: 'واردات CJ' },
  }[lang];
  const { data } = useSuspenseQuery(myShopsQuery);
  const user = useSessionUser();
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">{t.dashboard}</h1>
          <div className="flex gap-2">
            {data.isAdmin && <Link to="/admin" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">{t.admin}</Link>}
            <SignOut />
          </div>
        </div>
        <TeamInvitations invitations={data.invitations}/>
        {!data.isAdmin && data.shops.some(s => s.role === 'owner') && <div className="mt-6"><OwnerChecklist confirmed={!!user?.email_confirmed_at} /></div>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.shops.map((s) => (
            <div key={s.id} className="rounded-[var(--radius)] border border-border bg-card p-5">
              <ShopLogo name={s.name} logoUrl={s.logo_url} logoSvg={s.logo_svg} variants={s.logo_variants} color={s.primary_color} />
              <h2 className="mt-3 text-xl font-bold">{s.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.slogan}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.role==='owner'?'Eigenaar':s.role==='manager'?'Beheerder':s.role==='editor'?'Bewerker':'Alleen lezen'}</p>
              <div className="mt-4 flex items-center justify-between">
                <Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "products" }} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-ink-foreground">Beheren</Link>
                <Link to="/s/$slug" params={{ slug: s.slug }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ExternalLink className="h-4 w-4" />{s.published ? "Bekijk" : "Concept"}</Link>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                <Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "orders" }} className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted"><ShoppingBag className="size-4" aria-hidden="true" />{t.orders}</Link>
                <Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "results" }} className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted"><BarChart3 className="size-4" aria-hidden="true" />{labels.results}</Link>
                {s.role !== 'viewer' && <Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "marketing" }} className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted"><Megaphone className="size-4" aria-hidden="true" />{labels.marketing}</Link>}
                {s.role === 'owner' && <Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "cj" }} className="rounded-md px-2 py-2 text-sm hover:bg-muted">{labels.supplier}</Link>}
              </div>
            </div>
          ))}
          <Link to="/nieuw" className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-[var(--radius)] border-2 border-dashed border-border bg-card/40 text-primary transition-colors hover:bg-card">
            <Plus className="h-8 w-8" /><span className="font-semibold">{t.newShop}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
