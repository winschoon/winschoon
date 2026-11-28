import { useState } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Copy, Puzzle } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { growthQuery } from '@/lib/growth-queries';
import { moderateReview, saveDiscount, setShopApp, toggleDiscount } from '@/lib/growth.functions';
import { Stars } from '@/components/shop/ShopGrowth';
import type { ShopRow } from '@/lib/owner-types';
export function AppStore({ shop }: { shop: ShopRow }) {
  const { data } = useSuspenseQuery(growthQuery(shop.id)); const qc = useQueryClient(); const refresh = () => { qc.invalidateQueries({ queryKey: ['growth', shop.id] }); qc.invalidateQueries({ queryKey: ['public-apps', shop.id] }); };
  const err = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Opslaan mislukt');
  const setApp = useMutation({ mutationFn: useServerFn(setShopApp), onSuccess: refresh, onError: err });
  const addCode = useMutation({ mutationFn: useServerFn(saveDiscount), onSuccess: () => { refresh(); setCode(''); toast.success('Kortingscode gemaakt'); }, onError: err });
  const flip = useMutation({ mutationFn: useServerFn(toggleDiscount), onSuccess: refresh });
  const mod = useMutation({ mutationFn: useServerFn(moderateReview), onSuccess: refresh });
  const [code, setCode] = useState(''); const [pct, setPct] = useState('10');
  const state = (k: string) => data.shopApps.find(a => a.app_key === k);
  const gaSettings = state('analytics')?.settings; const [ga, setGa] = useState(gaSettings && typeof gaSettings === 'object' && !Array.isArray(gaSettings) && typeof gaSettings['ga_id'] === 'string' ? gaSettings['ga_id'] : '');
  const on = (k: string) => state(k)?.enabled === true;
  const base = typeof window === 'undefined' ? '' : `${window.location.origin}/s/${shop.slug}`;
  const cats = [...new Set(data.apps.map(a => a.category))];
  return <section className="space-y-10"><div><h2 className="flex items-center gap-2 text-2xl font-bold"><Puzzle />App Store</h2><p className="mt-1 text-muted-foreground">Alle apps zijn gratis. Zet aan wat je nodig hebt.</p>
    {cats.map(c => <div key={c} className="mt-6"><h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{c}</h3><div className="mt-2 grid gap-3 sm:grid-cols-2">{data.apps.filter(a => a.category === c).map(a => <article key={a.key} className="app-item"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><h4 className="font-bold">{a.name}</h4><p className="text-sm text-muted-foreground">{a.description}</p>{a.needs_setup && <p className="mt-1 text-xs font-semibold text-amber-700">Koppeling nodig — binnenkort beschikbaar</p>}</div><Switch aria-label={a.name} checked={on(a.key)} disabled={a.needs_setup || setApp.isPending} onCheckedChange={v => setApp.mutate({ data: { shopId: shop.id, key: a.key, enabled: v } })} /></div>
      {a.key === 'analytics' && on('analytics') && <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); setApp.mutate({ data: { shopId: shop.id, key: 'analytics', enabled: true, settings: { ga_id: ga.trim() } } }); }}><Input aria-label="Google Analytics meet-ID" placeholder="G-ABC123XYZ" value={ga} onChange={e => setGa(e.target.value)} /><Button type="submit" size="sm">Opslaan</Button></form>}
    </article>)}</div></div>)}</div>
    {on('discounts') && <div><h2 className="text-xl font-bold">Kortingscodes</h2><form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); addCode.mutate({ data: { shopId: shop.id, code, percent: Number(pct) } }); }}><div><Label htmlFor="dc-code">Code</Label><Input id="dc-code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="WELKOM10" required /></div><div className="w-24"><Label htmlFor="dc-pct">Korting %</Label><Input id="dc-pct" type="number" min={1} max={90} value={pct} onChange={e => setPct(e.target.value)} /></div><Button type="submit" disabled={addCode.isPending}>Toevoegen</Button></form><ul className="mt-4 divide-y divide-border">{data.codes.map(c => <li key={c.id} className="flex items-center justify-between py-2"><span><strong>{c.code}</strong> · {c.percent}% · {c.uses}× gebruikt</span><Switch aria-label={`${c.code} actief`} checked={c.active} onCheckedChange={v => flip.mutate({ data: { id: c.id, active: v } })} /></li>)}</ul></div>}
    {on('reviews') && <div><h2 className="text-xl font-bold">Reviews</h2>{data.reviews.length === 0 ? <p className="mt-2 text-muted-foreground">Nog geen reviews.</p> : <ul className="mt-3 divide-y divide-border">{data.reviews.map(r => <li key={r.id} className="py-3"><p className="font-semibold">{r.name} <Stars n={r.rating} /> <span className="text-sm font-normal text-muted-foreground">· {r.product?.name}</span></p>{r.body && <p className="text-sm">{r.body}</p>}<div className="mt-2 flex gap-2">{!r.approved && <Button size="sm" onClick={() => mod.mutate({ data: { id: r.id, approved: true } })}>Goedkeuren</Button>}{r.approved && <Button size="sm" variant="outline" onClick={() => mod.mutate({ data: { id: r.id, approved: false } })}>Verbergen</Button>}<Button size="sm" variant="ghost" onClick={() => mod.mutate({ data: { id: r.id, approved: null } })}>Verwijderen</Button></div></li>)}</ul>}</div>}
    {on('newsletter') && <div><h2 className="text-xl font-bold">Nieuwsbrief ({data.subscribers.length})</h2><Button className="mt-2" variant="outline" size="sm" disabled={!data.subscribers.length} onClick={() => { void navigator.clipboard.writeText(data.subscribers.map(s => s.email).join('\n')); toast.success('E-mailadressen gekopieerd'); }}><Copy />Kopieer adressen</Button></div>}
    <div><h2 className="text-xl font-bold">Productfeeds</h2><p className="mt-1 text-sm text-muted-foreground">Plak deze links in Google Merchant Center en Meta Commerce Manager.</p>{[['Google Shopping', `${base}/merchant.xml`], ['Meta-catalogus (Facebook & Instagram)', `${base}/meta.xml`]].map(([l, u]) => <div key={l} className="mt-3"><Label>{l}</Label><div className="flex gap-2"><Input readOnly value={u} aria-label={l} /><Button variant="outline" onClick={() => void navigator.clipboard.writeText(u ?? '')}>Kopieer</Button></div></div>)}</div>
  </section>;
}
