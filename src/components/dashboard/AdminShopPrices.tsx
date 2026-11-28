import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { getMarketAccount, saveMarketListing } from '@/lib/marketplace.functions';
import { formatPrice } from '@/lib/format';
export function AdminShopPrices() {
  const qc = useQueryClient(); const account = useQuery({ queryKey: ['market-account'], queryFn: () => getMarketAccount() });
  const [shopId, setShopId] = useState(''), [price, setPrice] = useState(''), [listed, setListed] = useState(false);
  const save = useMutation({ mutationFn: useServerFn(saveMarketListing), onSuccess: () => { qc.invalidateQueries({ queryKey: ['market-account'] }); qc.invalidateQueries({ queryKey: ['marketplace'] }); toast.success('Vraagprijs opgeslagen'); }, onError: e => toast.error(e.message) });
  return <section className="my-8 border-b border-border pb-8"><h2 className="mb-5 text-2xl font-semibold">Vraagprijs per winkel</h2><form className="grid max-w-2xl items-end gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save.mutate({ data: { shopId, price: Math.round(Number(price) * 100), summary: 'Een Winschoon-webshop met eigen identiteit. Bekijk de werkelijke cijfers en producten.', listed } }); }}><div><Label htmlFor="sale-shop">Winkel</Label><select id="sale-shop" className="select-control mt-1 w-full" required value={shopId} onChange={e => { const id = e.target.value; setShopId(id); const row = account.data?.listings.find(l => l.shop_id === id); setPrice(row ? String(row.asking_price_cents / 100) : ''); setListed(row?.status === 'listed'); }}><option value="">Kies een winkel</option>{account.data?.shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div><div><Label htmlFor="sale-price">Vraagprijs (€)</Label><Input id="sale-price" type="number" min="0.01" step="0.01" max="10000000" value={price} onChange={e => setPrice(e.target.value)} required /></div><label className="flex items-center gap-3 text-sm"><Checkbox checked={listed} onCheckedChange={v => setListed(v === true)} />Op de markt tonen</label><Button type="submit" disabled={save.isPending || !shopId}><Save />Opslaan</Button></form>{account.data?.listings.map(l => <p key={l.id} className="mt-4 text-sm text-muted-foreground">{account.data?.shops.find(s => s.id === l.shop_id)?.name ?? 'Winkel'} · {formatPrice(l.asking_price_cents)} · {l.status}</p>)}</section>;
}