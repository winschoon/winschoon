import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { setOrderStatus } from '@/lib/owner.functions';
import { formatPrice } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import type { OrderRow } from '@/lib/owner-types';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

type Status = 'nieuw' | 'betaald' | 'verzonden' | 'geannuleerd';
export function OrderManager({ orders, refresh }: { orders: OrderRow[]; refresh: () => void }) {
  const { t, lang } = useLang();
  const [selected, setSelected] = useState<OrderRow | null>(null);
  const save = useServerFn(setOrderStatus);
  const mut = useMutation({ mutationFn: save, onSuccess: refresh, onError: () => toast.error('Could not update order') });
  const labels: Record<Status, string> = lang === 'nl' ? { nieuw: 'Nieuw', betaald: 'Betaald', verzonden: 'Verzonden', geannuleerd: 'Geannuleerd' } : lang === 'en' ? { nieuw: 'New', betaald: 'Paid', verzonden: 'Shipped', geannuleerd: 'Cancelled' } : lang === 'fa' ? { nieuw: 'جدید', betaald: 'پرداخت شده', verzonden: 'ارسال شده', geannuleerd: 'لغو شده' } : { nieuw: 'نوی', betaald: 'تادیه شوی', verzonden: 'لېږل شوی', geannuleerd: 'لغوه شوی' };
  return <section><h2 className="text-2xl font-bold">{t.orders}</h2>{orders.length === 0 ? <div className="empty-state"><ShoppingBag /><p>{lang === 'nl' ? 'Nog geen bestellingen.' : lang === 'en' ? 'No orders yet.' : lang === 'fa' ? 'هنوز سفارشی نیست.' : 'تر اوسه فرمایش نشته.'}</p></div> :
    <div className="mt-6 overflow-x-auto"><table className="data-table"><thead><tr><th>{lang === 'nl' ? 'Datum' : lang === 'en' ? 'Date' : lang === 'fa' ? 'تاریخ' : 'نېټه'}</th><th>{t.name}</th><th>{lang === 'nl' ? 'Totaal' : lang === 'en' ? 'Total' : lang === 'fa' ? 'مجموع' : 'ټول'}</th><th>Status</th><th /></tr></thead><tbody>{orders.map((o) => <tr key={o.id}><td>{new Date(o.created_at).toLocaleDateString(lang === 'nl' ? 'nl-NL' : lang === 'fa' ? 'fa-AF' : lang === 'ps' ? 'ps-AF' : 'en-GB')}</td><td><p className="font-semibold">{o.customer_name}</p><p className="text-xs text-muted-foreground">{o.customer_email}</p></td><td>{formatPrice(o.total_cents)}</td><td><select aria-label={`Status ${o.customer_name}`} value={o.status} disabled={mut.isPending} className="select-control" onChange={(e) => mut.mutate({ data: { id: o.id, status: e.target.value as Status } })}>{Object.entries(labels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></td><td><Button variant="outline" size="sm" onClick={() => setSelected(o)}>{lang === 'nl' ? 'Details' : lang === 'en' ? 'Details' : lang === 'fa' ? 'جزئیات' : 'تفصیل'}</Button></td></tr>)}</tbody></table></div>}
    <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}><DialogContent><DialogTitle>{t.order} · {selected?.id.slice(0, 8)}</DialogTitle>{selected && <div className="space-y-3 text-sm"><p className="font-semibold">{selected.customer_name}</p><a href={`mailto:${selected.customer_email}`} className="text-primary underline">{selected.customer_email}</a><p className="whitespace-pre-line">{selected.address}</p><ul className="divide-y divide-border">{Array.isArray(selected.items) && selected.items.map((item, i) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const name = typeof item['name'] === 'string' ? item['name'] : '';
      const qty = typeof item['qty'] === 'number' ? item['qty'] : 1;
      const price = typeof item['price_cents'] === 'number' ? item['price_cents'] : 0;
      return <li key={i} className="flex justify-between gap-3 py-3"><span>{qty} × {name}</span><span>{formatPrice(price * qty)}</span></li>;
    })}</ul><p className="text-end text-lg font-bold">{formatPrice(selected.total_cents)}</p></div>}</DialogContent></Dialog>
  </section>;
}
