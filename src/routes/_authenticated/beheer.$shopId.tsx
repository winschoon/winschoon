import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Package, ShoppingBag, FileText, Settings, Puzzle, Image, ArrowLeft, ExternalLink, Megaphone, BarChart3, Store, Users } from 'lucide-react';
import { Suspense } from 'react';
import { AppStore } from '@/components/dashboard/AppStore';
import { MarketingCentre } from '@/components/dashboard/MarketingCentre';
import { ResultsDashboard } from '@/components/dashboard/ResultsDashboard';
import { SiteHeader } from '@/components/site/SiteHeader';
import { ShopLogo } from '@/components/shop/ShopLogo';
import { Button } from '@/components/ui/button';
import { ProductManager } from '@/components/dashboard/ProductManager';
import { OrderManager } from '@/components/dashboard/OrderManager';
import { PageManager } from '@/components/dashboard/PageManager';
import { ShopSettings } from '@/components/dashboard/ShopSettings';
import { AppsManager } from '@/components/dashboard/AppsManager';
import { Studio } from '@/components/dashboard/Studio';
import { ownerShopQuery } from '@/lib/owner-queries';
import { useLang } from '@/lib/i18n';
import { CjAutopilot } from '@/components/dashboard/CjAutopilot';
import { cjShopQuery } from '@/lib/cj-queries';
import { qualityQuery } from '@/lib/quality-queries';
import { resultsQuery } from '@/lib/growth-queries';
import { TeamManager } from '@/components/dashboard/TeamManager';
import { ShopReadOnly } from '@/components/dashboard/ShopReadOnly';
import { teamQuery } from '@/lib/team-queries';

export const Route = createFileRoute('/_authenticated/beheer/$shopId')({
  validateSearch: (s: Record<string, unknown>) => ({ tab: typeof s['tab'] === 'string' ? s['tab'] : 'products' }),
  loaderDeps: ({search}) => ({tab:search.tab}),
  loader: async ({ context, params, deps }) => { const shop = await context.queryClient.ensureQueryData(ownerShopQuery(params.shopId)); if(deps.tab==='cj'&&shop.role==='owner') await context.queryClient.ensureQueryData(cjShopQuery(params.shopId)); if(deps.tab==='team'&&shop.role==='owner')await context.queryClient.ensureQueryData(teamQuery(params.shopId)); if(deps.tab==='results') await Promise.all([context.queryClient.ensureQueryData(qualityQuery(params.shopId)),context.queryClient.ensureQueryData(resultsQuery(params.shopId))]); return shop; },
  head: () => ({ meta: [{ title: 'Winkel beheren - WINSCHOON' }, { name: 'description', content: 'Beheer je producten, bestellingen, pagina’s en instellingen.' }, { property: 'og:title', content: 'Winkel beheren - WINSCHOON' }, { property: 'og:description', content: 'Je Winschoon-winkel beheren.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  errorComponent: () => <div className="p-10 text-center"><h1 className="text-2xl font-bold">Geen toegang tot deze winkel</h1><Link to="/dashboard" className="mt-4 inline-block text-primary">Mijn winkels</Link></div>,
  notFoundComponent: () => <p className="p-10 text-center">Winkel niet gevonden.</p>,
  component: ManageShop,
});
function ManageShop() {
  const { shopId } = Route.useParams(); const { tab: requestedTab } = Route.useSearch();
  const { data } = useSuspenseQuery(ownerShopQuery(shopId)); const qc = useQueryClient(); const { t } = useLang();
  const owner=data.role==='owner';const viewer=data.role==='viewer';
  const allowed=(id:string)=>owner||(!['team','settings','cj','store','apps'].includes(id)&&(!viewer||['products','orders','pages','results'].includes(id)));
  const tab=allowed(requestedTab)?requestedTab:'products';
  const refresh = () => { qc.invalidateQueries({ queryKey: ['owner-shop', shopId] }); qc.invalidateQueries({ queryKey: ['shop', data.shop.slug] }); qc.invalidateQueries({ queryKey: ['my-shops'] }); qc.invalidateQueries({ queryKey: ['home'] }); qc.invalidateQueries({ queryKey: ['network'] }); };
  const tabs = [{ id: 'products', icon: Package, label: t.products }, { id: 'orders', icon: ShoppingBag, label: t.orders }, { id: 'pages', icon: FileText, label: t.pages }, { id: 'studio', icon: Image, label: t.studio }, { id: 'apps', icon: Puzzle, label: t.apps }, { id: 'cj', icon: Package, label: 'CJ Autopilot' }, { id: 'store', icon: Store, label: 'App Store' }, { id: 'marketing', icon: Megaphone, label: 'Marketing' }, { id: 'results', icon: BarChart3, label: 'Resultaten' }, { id: 'settings', icon: Settings, label: t.settings },{id:'team',icon:Users,label:'Team'}].filter(x=>allowed(x.id));
  return <div className="min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-6xl px-4 py-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Button variant="ghost" size="icon" asChild><Link to="/dashboard" aria-label={t.dashboard}><ArrowLeft /></Link></Button><ShopLogo name={data.shop.name} logoUrl={data.shop.logo_url} logoSvg={data.shop.logo_svg} variants={data.shop.logo_variants} color={data.shop.primary_color} className="h-10 w-10" /><h1 className="min-w-0 truncate text-2xl font-bold">{data.shop.name}</h1></div><Button variant="outline" asChild><Link to="/s/$slug" params={{ slug: data.shop.slug }}><ExternalLink />{t.exploreShops}</Link></Button></div>
    <div className="dashboard-layout"><nav className="dashboard-nav" aria-label={t.dashboard}>{tabs.map((x) => <Button key={x.id} variant={tab === x.id ? 'secondary' : 'ghost'} className="justify-start" asChild><Link to="/beheer/$shopId" params={{ shopId }} search={{ tab: x.id }}><x.icon />{x.label}</Link></Button>)}</nav><div className="min-w-0">{viewer&&tab!=='results'?<ShopReadOnly tab={tab} products={data.products} orders={data.orders} pages={data.pages}/>:<>{tab==='team'&&<TeamManager shopId={shopId}/>} {tab === 'cj' && <Suspense fallback={<p>Laden…</p>}><CjAutopilot shop={data.shop}/></Suspense>}{tab === 'products' && <ProductManager shop={data.shop} products={data.products} files={data.files} refresh={refresh} />}{tab === 'orders' && <OrderManager orders={data.orders} refresh={refresh} />}{tab === 'pages' && <PageManager shop={data.shop} pages={data.pages} refresh={refresh} />}{tab === 'settings' && <ShopSettings key={data.shop.id} shop={data.shop} refresh={refresh} />}{tab === 'apps' && <AppsManager shop={data.shop} products={data.products} links={data.links} refresh={refresh} />}{(tab === 'store' || tab === 'marketing' || tab === 'results') && <Suspense fallback={<p className="text-muted-foreground">Laden…</p>}>{tab === 'store' && <AppStore shop={data.shop} />}{tab === 'marketing' && <MarketingCentre shop={data.shop} />}{tab === 'results' && <ResultsDashboard shopId={shopId} readOnly={viewer} />}</Suspense>}{tab === 'studio' && <Studio shop={data.shop} products={data.products} refresh={refresh} />}{!tabs.some((x) => x.id === tab) && <ProductManager shop={data.shop} products={data.products} files={data.files} refresh={refresh} />}</>}</div></div>
  </main></div>;
}
