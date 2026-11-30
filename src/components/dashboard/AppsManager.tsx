import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Upload, Link2, Download, Plug, ExternalLink, QrCode, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { updateShop, importProducts, createShortLink, deleteShortLink } from '@/lib/owner.functions';
import { csvToProducts, type CsvProduct } from '@/lib/csv';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import type { ShopRow, ProductRow, LinkRow } from '@/lib/owner-types';

const SUPPLIERS = ['CJ Dropshipping', 'AliExpress', 'Spocket', 'BigBuy', 'Printful', 'Printify'];
export function AppsManager({ shop, products, links, refresh }: { shop: ShopRow; products: ProductRow[]; links: LinkRow[]; refresh: () => void }) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const raw = shop.features && typeof shop.features === 'object' && !Array.isArray(shop.features) ? shop.features : {};
  const features: Record<string, boolean | string[]> = {};
  for (const [k, v] of Object.entries(raw)) { if (typeof v === 'boolean') features[k] = v; else if (Array.isArray(v)) features[k] = v.filter((x): x is string => typeof x === 'string'); }
  const save = useServerFn(updateShop); const importing = useServerFn(importProducts); const makeLink = useServerFn(createShortLink); const removeLink = useServerFn(deleteShortLink);
  const [rows, setRows] = useState<CsvProduct[]>([]); const [fileName, setFileName] = useState('');
  const [qr, setQr] = useState<{ image: string; url: string } | null>(null);
  const toggle = useMutation({ mutationFn: save, onSuccess: refresh, onError: () => toast.error('Error') });
  const imp = useMutation({ mutationFn: importing, onSuccess: (r) => { toast.success(`${r.count} ${t.products}`); setRows([]); setFileName(''); refresh(); }, onError: () => toast.error('Import failed') });
  const link = useMutation({ mutationFn: makeLink, onSuccess: (r) => { if (r.ok) { toast.success(`/k/${r.code}`); refresh(); } else toast.error(r.error); } });
  const del = useMutation({ mutationFn: removeLink, onSuccess: refresh });
  const cards = [
    { id: 'affiliate', icon: ExternalLink, title: txt('Affiliate-producten','Affiliate products','شریک محصولات'), desc: 'Advertentie - via partnerlink' },
    { id: 'csv', icon: Upload, title: txt('CSV-import','CSV import','CSV واردول'), desc: txt('Voeg producten toe vanuit een CSV-bestand.','Add products from a CSV file.','له CSV فایل څخه محصولات اضافه کړئ.') },
    { id: 'digital', icon: Download, title: t.digital, desc: txt('Privé downloadlinks voor je digitale producten.','Private download links for digital products.','د ډیجیټل محصولاتو شخصي لینکونه.') },
    { id: 'shortlinks', icon: QrCode, title: txt('NFC / QR korte links','NFC / QR short links','NFC / QR لنډ لینکونه'), desc: '/k/:code → product' },
  ];
  const setFeature = (key: string, enabled: boolean) => toggle.mutate({ data: { shopId: shop.id, features: { ...features, [key]: enabled } } });
  return <section><h2 className="text-2xl font-bold">{t.apps}</h2><div className="mt-6 grid gap-3 sm:grid-cols-2">{cards.map((c) => <article key={c.id} className="app-item"><div className="flex items-center justify-between gap-3"><c.icon className="h-6 w-6 text-primary" /><Switch aria-label={c.title} checked={features[c.id] === true} onCheckedChange={(on) => setFeature(c.id, on)} disabled={toggle.isPending} /></div><h3 className="mt-3 text-lg font-bold">{c.title}</h3><p className="mt-1 text-sm text-muted-foreground">{c.desc}</p></article>)}</div>
    <h3 className="mt-10 text-xl font-bold">{txt('Leveranciers','Suppliers','عرضه کوونکي')}</h3><p className="mt-2 text-sm text-muted-foreground">{txt('Voorbereide aansluitingen — nog niet verbonden. Geen automatische bestellingen.','Prepared connections — not connected yet. No automatic orders.','چمتو اړیکې — لا وصل نه دي. اتومات فرمایشونه نشته.')}</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SUPPLIERS.map((s) => <article key={s} className="app-item"><div className="flex items-center justify-between gap-3"><Plug className="h-5 w-5 text-muted-foreground" /><Switch aria-label={s} checked={features[`supplier:${s}`] === true} onCheckedChange={(on) => setFeature(`supplier:${s}`, on)} disabled={toggle.isPending} /></div><h3 className="mt-3 text-base font-semibold">{s}</h3><p className="mt-1 text-xs text-muted-foreground">{txt('Binnenkort','Coming soon','ژر به راشي')}</p></article>)}</div>
    {features['csv'] === true && <section className="mt-10 border-t border-border pt-8"><h3 className="text-xl font-bold">CSV</h3><p className="mt-2 text-sm text-muted-foreground">name, description, price, category, image_url</p><label className="mt-4 block"><Input aria-label="CSV" type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2_000_000) { toast.error(txt('Maximaal 2 MB','Maximum 2 MB','تر ۲ MB')); return; } const parsed = csvToProducts(await f.text()); setRows(parsed); setFileName(f.name); if (!parsed.length) toast.error(txt('Geen producten gevonden. Controleer de kolomnamen.','No products found. Check the headers.','محصولات ونه موندل شول. سرلیکونه وګورئ.')); }} /></label>{rows.length > 0 && <div className="mt-4"><p className="text-sm font-semibold">{fileName} · {rows.length} {t.products.toLowerCase()}</p><ul className="mt-2 text-sm text-muted-foreground">{rows.slice(0, 5).map((r, i) => <li key={i}>{r.name} · € {(r.price_cents / 100).toFixed(2)}</li>)}</ul><Button className="mt-4" disabled={imp.isPending} onClick={() => imp.mutate({ data: { shopId: shop.id, rows } })}><Upload />{txt('Importeren','Import','واردول')}</Button></div>}</section>}
    {features['shortlinks'] === true && <section className="mt-10 border-t border-border pt-8"><h3 className="text-xl font-bold">NFC / QR</h3><form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const code = String(f.get('code') ?? '').trim(); link.mutate({ data: { shopId: shop.id, productId: String(f.get('product')), ...(code ? { code } : {}) } }); }}><div className="min-w-0 flex-1"><Label htmlFor="link-product">{t.products}</Label><select id="link-product" name="product" className="select-control w-full" required>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div><div><Label htmlFor="link-code">Code</Label><Input id="link-code" name="code" placeholder="auto" pattern="[a-zA-Z0-9_-]{3,32}" /></div><Button type="submit" disabled={link.isPending || !products.length}><Link2 />{t.add}</Button></form><ul className="mt-5 divide-y divide-border">{links.map((l) => <li key={l.code} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-mono text-sm">/k/{l.code}</p><p className="text-xs text-muted-foreground">{products.find((p) => p.id === l.product_id)?.name} · {l.clicks} clicks</p></div><div className="flex gap-1"><Button size="icon" variant="outline" aria-label={`QR ${l.code}`} onClick={async () => { const url = `${window.location.origin}/k/${l.code}`; const QR = await import('qrcode'); const image = await QR.toDataURL(url, { width: 320, margin: 2 }); setQr({ image, url }); }}><QrCode /></Button><Button size="icon" variant="ghost" aria-label={`${t.delete} ${l.code}`} onClick={() => del.mutate({ data: { code: l.code } })}><Trash2 /></Button></div></li>)}</ul></section>}
    <Dialog open={!!qr} onOpenChange={(o) => { if (!o) setQr(null); }}><DialogContent><DialogTitle>QR / NFC</DialogTitle>{qr && <div className="text-center"><img src={qr.image} alt="QR code" width={320} height={320} className="mx-auto" /><p className="mt-2 break-all font-mono text-xs">{qr.url}</p><div className="mt-4 flex justify-center gap-2"><Button variant="outline" onClick={() => navigator.clipboard.writeText(qr.url).then(() => toast.success('✓'))}>{txt('Kopiëren','Copy','کاپي')}</Button><Button asChild><a download="winschoon-qr.png" href={qr.image}><Download />PNG</a></Button></div></div>}</DialogContent></Dialog>
  </section>;
}
