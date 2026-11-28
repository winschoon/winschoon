import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { BarChart3, Lightbulb, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resultsQuery } from '@/lib/growth-queries';
import { getTips } from '@/lib/growth.functions';
import { formatPrice } from '@/lib/format';
import { QualityDashboard } from './QualityDashboard';
import { Suspense } from 'react';
export function ResultsDashboard({ shopId,readOnly=false }: { shopId: string; readOnly?:boolean }) {
  const { data: r } = useSuspenseQuery(resultsQuery(shopId)); const tips = useMutation({ mutationFn: useServerFn(getTips) });
  const conv = r.visitors ? ((r.orders / r.visitors) * 100).toFixed(1) : '0';
  const cards: [string, string][] = [['Bezoekers', String(r.visitors)], ['Paginaweergaven', String(r.views)], ['In winkelwagen', String(r.carts)], ['Bestellingen', String(r.orders)], ['Omzet (betaald)', formatPrice(r.revenue_cents)], ['Conversie', `${conv}%`], ['Nieuwsbrief', String(r.subscribers)], ['Via doorverwijzing', String(r.referred_orders)]];
  return <section className="space-y-8"><div><h2 className="flex items-center gap-2 text-2xl font-bold"><BarChart3 />Resultaten</h2><p className="text-muted-foreground">Laatste 30 dagen</p></div>
    <Suspense fallback={<p>Laden…</p>}><QualityDashboard shopId={shopId} readOnly={readOnly}/></Suspense>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{cards.map(([l, v]) => <div key={l} className="app-item"><p className="text-2xl font-bold">{v}</p><p className="text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="grid gap-6 md:grid-cols-2"><div><h3 className="font-bold">Best verkocht</h3>{r.best_products.length ? <ol className="mt-2 list-decimal space-y-1 ps-5">{r.best_products.map(p => <li key={p.name}>{p.name} · {p.qty}×</li>)}</ol> : <p className="mt-2 text-muted-foreground">Nog geen verkopen.</p>}</div>
      <div><h3 className="font-bold">Welke post bracht klanten?</h3>{r.posts.length ? <ul className="mt-2 divide-y divide-border">{r.posts.map(p => <li key={p.track_code} className="py-2 text-sm"><p className="line-clamp-1 font-medium">{p.post_date} · {p.caption}</p><p className="text-muted-foreground">{p.orders} bestellingen · {formatPrice(p.revenue_cents)}</p></li>)}</ul> : <p className="mt-2 text-muted-foreground">Nog geen posts.</p>}</div></div>
    <div className="rounded-xl bg-secondary p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Lightbulb />Tips van de AI</h3><Button size="sm" onClick={() => tips.mutate({ data: { shopId } })} disabled={tips.isPending}>{tips.isPending ? <Loader2 className="animate-spin" /> : null}{tips.data ? 'Nieuwe tips' : 'Geef tips'}</Button></div>{tips.data?.tips.length ? <ul className="mt-3 list-disc space-y-1 ps-5">{tips.data.tips.map(t => <li key={t}>{t}</li>)}</ul> : tips.data ? <p className="mt-2 text-sm text-destructive">{tips.data.error}</p> : <p className="mt-2 text-sm text-muted-foreground">Klik voor drie tips op basis van je cijfers.</p>}{tips.isError && <p className="mt-2 text-sm text-destructive">Tips zijn nu niet beschikbaar.</p>}</div>
  </section>;
}
