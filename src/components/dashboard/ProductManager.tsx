import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Plus, Pencil, Trash2, Package, Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ProductVisual } from '@/components/shop/ProductVisual';
import { saveProduct, deleteProduct, addCjLink } from '@/lib/owner.functions';
import { formatPrice } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import type { ProductRow, ShopRow } from '@/lib/owner-types';
import {physicalPublishable} from '@/lib/cj';

type Props = { shop: ShopRow; products: ProductRow[]; files: { product_id: string; url: string }[]; refresh: () => void };
export function ProductManager({ shop, products, files, refresh }: Props) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const [editing, setEditing] = useState<ProductRow | 'new' | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const remove = useServerFn(deleteProduct);
  const [link, setLink] = useState('');
  const addLink = useMutation({ mutationFn: useServerFn(addCjLink), onSuccess: (r: { ok: boolean; reason: string; pending?: boolean }) => { if (r.ok) { toast.success(txt('Product toegevoegd','Product added','محصول اضافه شو') + (r.pending ? ' (tekst nog verbeteren)' : '')); setLink(''); refresh(); } else toast.error(r.reason); }, onError: () => toast.error(txt('Toevoegen mislukt','Adding failed','اضافه کول ناکام شول')) });
  const del = useMutation({ mutationFn: remove, onSuccess: () => { refresh(); setDeleting(null); }, onError: () => toast.error(txt('Verwijderen mislukt', 'Deletion failed', 'ړنګول ناکام شول')) });
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-2xl font-bold">{t.products}</h2><p className="mt-1 text-sm text-muted-foreground">{products.length} {t.products.toLowerCase()}</p></div>
      <Button onClick={() => setEditing('new')}><Plus />{t.add}</Button>
    </div>
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); addLink.mutate({ data: { shopId: shop.id, url: link } }); }}><div className="min-w-0 flex-1"><Label htmlFor="cj-link">{txt('Toevoegen via link','Add via link','د لینک له لارې اضافه کړئ')}</Label><Input id="cj-link" type="url" required maxLength={500} placeholder="https://cjdropshipping.com/product/…" value={link} onChange={(e) => setLink(e.target.value)} /></div><Button type="submit" variant="outline" disabled={addLink.isPending}>{addLink.isPending ? <Loader2 className="animate-spin" /> : <Plus />}{txt('Toevoegen','Add','اضافه')}</Button></form>
    {products.length === 0 ? <div className="empty-state"><Package /><p>{txt('Je eerste product begint hier.', 'Add your first product.', 'خپل لومړی محصول اضافه کړئ.')}</p></div> :
      <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => <article key={p.id} className="min-w-0">
          <ProductVisual name={p.name} imageUrl={p.image_url} color={shop.primary_color} digital={p.is_digital} />
          <div className="mt-2 flex items-start justify-between gap-1"><div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold">{p.name}</p><p className="text-sm text-muted-foreground">{formatPrice(p.price_cents)}</p>{p.category&&<p className="text-xs text-muted-foreground">{p.category}</p>}{p.category_auto&&<p className="mt-0.5 inline-block rounded bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground">{txt('automatisch ingedeeld','auto-assigned','په اتومات ډول ټاکل شوی')}</p>}</div><Button size="icon" variant="ghost" title={t.edit} aria-label={`${t.edit}: ${p.name}`} onClick={() => setEditing(p)}><Pencil /></Button></div>
          <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{p.active ? txt('Actief','Active','فعال') : txt('Concept','Draft','مسوده')}{p.is_digital && <Download className="ms-1 inline h-3 w-3" />}</span><Button size="icon" variant="ghost" title={t.delete} aria-label={`${t.delete}: ${p.name}`} onClick={() => setDeleting(p.id)}><Trash2 className="text-muted-foreground" /></Button></div>
          {p.quality_reason&&<p className="mt-1 text-xs text-muted-foreground">{p.quality_reason}</p>}{p.text_pending&&<p className="mt-1 text-xs text-muted-foreground">tekst nog verbeteren</p>}
        </article>)}
      </div>}
    <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogTitle>{editing === 'new' ? t.add : t.edit}</DialogTitle>{editing && <ProductForm key={typeof editing === 'string' ? editing : editing.id} product={editing === 'new' ? null : editing} fileUrl={typeof editing !== 'string' ? files.find((f) => f.product_id === editing.id)?.url ?? '' : ''} shopId={shop.id} onDone={() => { setEditing(null); refresh(); }} />}</DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}><DialogContent><DialogTitle>{txt('Product verwijderen?', 'Delete product?', 'محصول ړنګ کړئ؟')}</DialogTitle><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleting(null)}>{txt('Annuleren','Cancel','لغوه کول')}</Button><Button variant="destructive" disabled={del.isPending} onClick={() => { if (deleting) del.mutate({ data: { id: deleting } }); }}>{t.delete}</Button></div></DialogContent></Dialog>
  </section>;
}

function ProductForm({ product, fileUrl, shopId, onDone }: { product: ProductRow | null; fileUrl: string; shopId: string; onDone: () => void }) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const save = useServerFn(saveProduct);
  const [digital, setDigital] = useState(product?.is_digital ?? false);
  const [affiliate, setAffiliate] = useState(product?.is_affiliate ?? false);
  const [active, setActive] = useState(product?.active ?? false);
  const mut = useMutation({ mutationFn: save, onSuccess: () => { toast.success(txt('Opgeslagen','Saved','خوندي شو')); onDone(); }, onError: () => toast.error(txt('Opslaan mislukt','Save failed','خوندي کول ناکام شول')) });
  return <form className="space-y-4" onSubmit={(e) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    mut.mutate({ data: { shopId, ...(product ? { id: product.id } : {}), name: String(f.get('name') ?? ''), description: String(f.get('description') ?? ''), price_cents: Math.round(Number(f.get('price')) * 100), category: String(f.get('category') ?? ''), image_url: String(f.get('image') ?? ''), is_digital: digital, is_affiliate: affiliate, affiliate_url: String(f.get('affiliate') ?? ''), supplier: String(f.get('supplier') ?? ''), active, download_url: String(f.get('download') ?? '') } });
  }}>
    <div><Label htmlFor="p-name">{t.name}</Label><Input id="p-name" name="name" defaultValue={product?.name ?? ''} required maxLength={200} /></div>
    <div><Label htmlFor="p-desc">{txt('Beschrijving','Description','تفصیل')}</Label><Textarea id="p-desc" name="description" defaultValue={product?.description ?? ''} rows={3} /></div>
    <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="p-price">{txt('Prijs (€)','Price (€)','بیه (€)')}</Label><Input id="p-price" name="price" type="number" min="0" step="0.01" defaultValue={(product?.price_cents ?? 0) / 100} required /></div><div><Label htmlFor="p-cat">{txt('Categorie','Category','کټګوري')}</Label><Input id="p-cat" name="category" defaultValue={product?.category ?? ''} /></div></div>
    <div><Label htmlFor="p-image">{txt('Afbeelding URL','Image URL','د انځور URL')}</Label><Input id="p-image" name="image" defaultValue={product?.image_url ?? ''} placeholder="https://…" /></div>
    <div className="setting-row"><Label htmlFor="p-active">{txt('Zichtbaar in winkel','Visible in shop','په دوکان کې ښکاره')}</Label><Switch id="p-active" checked={active} disabled={!digital&&(!product||!physicalPublishable(product))} onCheckedChange={setActive} /></div>
    {!digital&&product?.quality_reason&&<p className="text-sm text-muted-foreground">{product.quality_reason}</p>}
    <div className="setting-row"><Label htmlFor="p-digital">{t.digital}</Label><Switch id="p-digital" checked={digital} onCheckedChange={setDigital} /></div>
    {digital && <div><Label htmlFor="p-file">{txt('Privé download-URL','Private download URL','شخصي ډاونلوډ URL')}</Label><Input id="p-file" name="download" defaultValue={fileUrl} placeholder="https://…" /><p className="mt-1 text-xs text-muted-foreground">{txt('Alleen zichtbaar voor jou. Deel na betaling met je klant.','Visible only to you. Share with your customer after payment.','یوازې تاسو یې وینئ. له پیسو وروسته یې پیرودونکي ته ورکړئ.')}</p></div>}
    <div className="setting-row"><Label htmlFor="p-affiliate">{txt('Affiliate-product','Affiliate product','شریک محصول')}</Label><Switch id="p-affiliate" checked={affiliate} onCheckedChange={setAffiliate} /></div>
    {affiliate && <div><Label htmlFor="p-partner">{txt('Partnerlink','Partner link','د شریک لینک')}</Label><Input id="p-partner" name="affiliate" defaultValue={product?.affiliate_url ?? ''} placeholder="https://…" required /><p className="mt-1 text-xs text-muted-foreground">Advertentie - via partnerlink</p></div>}
    <div><Label htmlFor="p-supplier">{txt('Leverancier','Supplier','عرضه کوونکی')}</Label><Input id="p-supplier" name="supplier" defaultValue={product?.supplier ?? ''} /></div>
    <Button type="submit" disabled={mut.isPending} className="w-full">{mut.isPending && <Loader2 className="animate-spin" />}{t.save}</Button>
  </form>;
}
