import { Suspense } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { ArrowLeft, CircleAlert, Megaphone } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Button } from '@/components/ui/button';
import { MarketingCentre } from '@/components/dashboard/MarketingCentre';
import { adminQuery, ownerShopQuery } from '@/lib/owner-queries';

/** Platform-level ad maker: one place for all own shops (never inside a single shop's menu). */
export const Route = createFileRoute('/_authenticated/admin_/advertentiemaker')({
  validateSearch: (s) => z.object({ shopId: z.string().uuid().optional() }).parse(s),
  loaderDeps: ({ search }) => ({ shopId: search.shopId }),
  loader: async ({ context, deps }) => {
    const admin = await context.queryClient.ensureQueryData(adminQuery);
    if (!admin.isAdmin) throw new Error('Geen toegang');
    if (deps.shopId) await context.queryClient.ensureQueryData(ownerShopQuery(deps.shopId));
    return null;
  },
  head: () => ({ meta: [{ title: 'Advertentiemaker | WINSCHOON' }, { name: 'description', content: 'Advertenties maken voor alle WINSCHOON-winkels.' }, { property: 'og:title', content: 'Advertentiemaker | WINSCHOON' }, { property: 'og:description', content: 'Platformtool voor advertenties.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  errorComponent: () => <div className="empty-state"><CircleAlert /><p>Alleen voor de platformbeheerder.</p></div>,
  component: AdMaker,
});

function AdMaker() {
  const { data } = useSuspenseQuery(adminQuery);
  const { shopId } = Route.useSearch();
  const shops = data.isAdmin ? data.shops.filter((s) => s.slug !== 'pootzijde') : [];
  return <div className="min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-6xl px-4 py-10">
    <Button variant="ghost" asChild><Link to="/admin"><ArrowLeft />Commandocentrum</Link></Button>
    <h1 className="mt-4 flex items-center gap-3 text-3xl font-bold"><Megaphone className="text-primary" />Advertentiemaker</h1>
    <p className="mt-2 text-muted-foreground">Kies een winkel. Maak een foto, video en tekst, download ze en plaats de advertentie zelf. Er wordt niets automatisch geplaatst.</p>
    <div className="mt-5 flex flex-wrap gap-2">{shops.map((s) => <Link key={s.id} to="/admin/advertentiemaker" search={{ shopId: s.id }} className={`rounded-full border px-4 py-1.5 text-sm ${s.id === shopId ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-secondary'}`}>{s.name}</Link>)}</div>
    <div className="mt-8">{shopId ? <Suspense fallback={<p className="text-muted-foreground">Laden…</p>}><ShopAds shopId={shopId} /></Suspense> : <p className="empty-state">Kies hierboven een winkel om te beginnen.</p>}</div>
  </main></div>;
}

function ShopAds({ shopId }: { shopId: string }) {
  const { data } = useSuspenseQuery(ownerShopQuery(shopId));
  return <MarketingCentre key={shopId} shop={data.shop} />;
}
