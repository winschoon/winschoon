import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Shield } from 'lucide-react';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { adminQuery } from '@/lib/owner-queries';
import { adminSetPublished, adminCloseSupport } from '@/lib/owner.functions';
import { useLang } from '@/lib/i18n';
import { LibraryAdmin } from '@/components/dashboard/LibraryAdmin';
import { CjAdmin } from '@/components/dashboard/CjAdmin';
import { cjAdminQuery } from '@/lib/cj-queries';
import { Suspense } from 'react';
import { QualityDashboard } from '@/components/dashboard/QualityDashboard';
import { qualityQuery } from '@/lib/quality-queries';
import { MaintenanceAdmin } from '@/components/dashboard/MaintenanceAdmin';
import { maintenanceAdminQuery } from '@/lib/maintenance-queries';
import { BatchScaling } from '@/components/dashboard/BatchScaling';
import { batchesQuery } from '@/lib/scaling-queries';
import { autopilotAdminQuery } from '@/lib/autopilot-queries';
import { AutopilotAdmin } from '@/components/dashboard/AutopilotAdmin';
import { AdminShopPrices } from '@/components/dashboard/AdminShopPrices';
import { AdminCommandCenter } from '@/components/dashboard/AdminCommandCenter';
import { AdminReviewRequests } from '@/components/dashboard/AdminReviewRequests';
export const Route = createFileRoute('/_authenticated/admin')({
  loader: async ({ context }) => { const admin=await context.queryClient.ensureQueryData(adminQuery); if(admin.isAdmin) await Promise.all([context.queryClient.ensureQueryData(cjAdminQuery), context.queryClient.ensureQueryData(qualityQuery()), context.queryClient.ensureQueryData(maintenanceAdminQuery), context.queryClient.ensureQueryData(batchesQuery), context.queryClient.ensureQueryData(autopilotAdminQuery)]); return admin; },
  head: () => ({ meta: [{ title: 'Platformbeheer - WINSCHOON' }, { name: 'description', content: 'WINSCHOON platformbeheer.' }, { property: 'og:title', content: 'Platformbeheer - WINSCHOON' }, { property: 'og:description', content: 'Winkels en hulpvragen beheren.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  errorComponent: () => <p className="p-10 text-center">Geen toegang.</p>,
  component: Admin,
});
function Admin() {
  const { data } = useSuspenseQuery(adminQuery); const { t } = useLang(); const qc = useQueryClient();
  const quality = data.isAdmin ? <div id="kwaliteit"><Suspense fallback={<p>Laden…</p>}><QualityDashboard /></Suspense></div> : null;
  const publish = useServerFn(adminSetPublished); const close = useServerFn(adminCloseSupport);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin'] }); qc.invalidateQueries({ queryKey: ['home'] }); };
  const pub = useMutation({ mutationFn: publish, onSuccess: refresh }); const sup = useMutation({ mutationFn: close, onSuccess: refresh });
  return <div className="min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-6xl px-4 py-10">{data.isAdmin&&<AdminCommandCenter shops={data.shops.filter((s)=>s.slug!=='pootzijde')} productCount={data.productCount} orderCount={data.orderCount} openSupport={data.support.filter((x)=>x.status==='open').length} />}<div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/admin/live">Live monitor</Link></Button><Button variant="outline" asChild><a href="#cj-orders">CJ-bestellingen</a></Button></div><h1 className="flex items-center gap-3 text-3xl font-bold"><Shield />{t.admin}</h1>{quality}{!data.isAdmin ? <div className="empty-state"><Shield /><p>Alleen voor de platformbeheerder.</p><Button asChild variant="outline"><Link to="/dashboard">{t.dashboard}</Link></Button></div> : <><div className="mt-6 grid grid-cols-3 gap-3">{[[data.shops.length, t.allShops], [data.productCount, t.products], [data.orderCount, t.orders]].map(([n,l]) => <div key={String(l)} className="app-item"><p className="text-3xl font-bold">{n}</p><p className="text-sm text-muted-foreground">{l}</p></div>)}</div><Button asChild variant="outline" className="mt-6"><Link to="/markt/beheer">Marktaanbod & overdrachten</Link></Button><Suspense fallback={<p>Laden…</p>}><MaintenanceAdmin /></Suspense><Suspense fallback={<p>Laden…</p>}><BatchScaling /></Suspense><Suspense fallback={<p>Laden…</p>}><AutopilotAdmin /></Suspense><AdminReviewRequests /><div id="prijzen"><AdminShopPrices /></div><div id="bibliotheek"><LibraryAdmin /></div><Suspense fallback={<p>Laden…</p>}><CjAdmin /></Suspense><div className="mt-8 overflow-x-auto"><table className="data-table"><thead><tr><th>{t.name}</th><th>URL</th><th>Published</th><th /></tr></thead><tbody>{data.shops.map((s) => <tr key={s.id}><td>{s.name}{s.is_demo && <span className="ms-2 text-xs text-muted-foreground">Demo</span>}</td><td><Link to="/s/$slug" params={{ slug: s.slug }} className="text-primary">/s/{s.slug}</Link></td><td><Switch aria-label={`Published ${s.name}`} checked={s.published} onCheckedChange={(on) => pub.mutate({ data: { shopId: s.id, published: on } })} /></td><td><Button asChild size="sm" variant="outline"><Link to="/beheer/$shopId" params={{ shopId: s.id }} search={{ tab: "products" }}>{t.edit}</Link></Button></td></tr>)}</tbody></table></div><h2 className="mt-10 text-2xl font-bold">{t.message}</h2><div className="mt-4 divide-y divide-border">{data.support.map((s) => <article key={s.id} className="py-4"><div className="flex items-start justify-between gap-4"><div><p className="font-semibold">{s.name}</p><a href={`mailto:${s.email}`} className="text-sm text-primary">{s.email}</a><p className="mt-2 whitespace-pre-wrap text-sm">{s.message}</p></div>{s.status === 'open' && <Button size="sm" variant="outline" onClick={() => sup.mutate({ data: { id: s.id } })}>✓</Button>}</div></article>)}</div></>}</main></div>;
}
