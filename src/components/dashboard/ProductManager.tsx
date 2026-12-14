import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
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
import { MAX_PRODUCT_PDF_BYTES } from '@/lib/product-pdf';
import { libraryQuery } from '@/lib/library-queries';
import { libraryPrice, type LibraryProduct, type ReadLang } from '@/lib/library';

type LibrarySource = { product: LibraryProduct; language: ReadLang };

type Props = { shop: ShopRow; products: ProductRow[]; files: { product_id: string; url: string }[]; refresh: () => void };
export function ProductManager({ shop, products, files, refresh }: Props) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const [editing, setEditing] = useState<ProductRow | 'new' | null>(null);
  const [librarySource, setLibrarySource] = useState<LibrarySource | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const remove = useServerFn(deleteProduct);
  const [link, setLink] = useState('');
  const addLink = useMutation({ mutationFn: useServerFn(addCjLink), onSuccess: (r: { ok: boolean; reason: string; pending?: boolean }) => { if (r.ok) { toast.success(txt('Product toegevoegd','Product added','محصول اضافه شو') + (r.pending ? ' (tekst nog verbeteren)' : '')); setLink(''); refresh(); } else toast.error(r.reason); }, onError: () => toast.error(txt('Toevoegen mislukt','Adding failed','اضافه کول ناکام شول')) });
  const del = useMutation({ mutationFn: remove, onSuccess: () => { refresh(); setDeleting(null); }, onError: () => toast.error(txt('Verwijderen mislukt', 'Deletion failed', 'ړنګول ناکام شول')) });
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-2xl font-bold">{t.products}</h2><p className="mt-1 text-sm text-muted-foreground">{products.length} {t.products.toLowerCase()}</p></div>
      <Button onClick={() => { setLibrarySource(null); setEditing('new'); }}><Plus />{t.add}</Button>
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
    <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogTitle>{editing === 'new' ? t.add : t.edit}</DialogTitle>{editing === 'new' && <LibraryPdfSelection onSelect={setLibrarySource}/>} {editing && <ProductForm key={typeof editing === 'string' ? `${editing}:${librarySource?.product.id}:${librarySource?.language}` : editing.id} product={editing === 'new' ? null : editing} fileUrl={typeof editing !== 'string' ? files.find((f) => f.product_id === editing.id)?.url ?? '' : ''} shopId={shop.id} librarySource={editing === 'new' ? librarySource : null} onDone={() => { setEditing(null); refresh(); }} />}</DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}><DialogContent><DialogTitle>{txt('Product verwijderen?', 'Delete product?', 'محصول ړنګ کړئ؟')}</DialogTitle><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleting(null)}>{txt('Annuleren','Cancel','لغوه کول')}</Button><Button variant="destructive" disabled={del.isPending} onClick={() => { if (deleting) del.mutate({ data: { id: deleting } }); }}>{t.delete}</Button></div></DialogContent></Dialog>
  </section>;
}

function LibraryPdfSelection({ onSelect }: { onSelect: (source: LibrarySource | null) => void }) {
  const { data: books, isError } = useQuery(libraryQuery);
  const [bookId, setBookId] = useState('');
  const [language, setLanguage] = useState<ReadLang>('nl');
  const choose = (id: string, lang: ReadLang) => { setBookId(id); setLanguage(lang); const product = books?.find(p => p.id === id); onSelect(product ? { product, language: lang } : null); };
  return <div className="space-y-2 border-b pb-4"><Label htmlFor="p-library">Bibliotheekproduct (optioneel)</Label><select id="p-library" className="w-full rounded-md border border-input bg-background p-2" value={bookId} onChange={e => choose(e.target.value, language)}><option value="">Eigen product toevoegen</option>{books?.map(p => <option key={p.id} value={p.id}>{p.title} · {formatPrice(libraryPrice(p.original_price))}</option>)}</select>{isError && <p role="alert">Bibliotheek laden mislukt. Probeer opnieuw.</p>}{bookId && <><Label htmlFor="p-library-language">Taal van het PDF-bestand</Label><select id="p-library-language" className="w-full rounded-md border border-input bg-background p-2" value={language} onChange={e => choose(bookId, e.target.value as ReadLang)}><option value="nl">Nederlands</option><option value="en">English</option><option value="ps">پښتو</option></select><p className="text-xs text-muted-foreground">Titel en prijs komen uit de bestaande bibliotheek. Kies de PDF in precies deze taal. Een bestaande taalversie wordt bijgewerkt.</p></>}</div>;
}

function ProductForm({ product, fileUrl, shopId, librarySource, onDone }: { product: ProductRow | null; fileUrl: string; shopId: string; librarySource: LibrarySource | null; onDone: () => void }) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const save = useServerFn(saveProduct);
  const [digital, setDigital] = useState(product?.is_digital ?? !!librarySource);
  const [affiliate, setAffiliate] = useState(product?.is_affiliate ?? false);
  const [active, setActive] = useState(product?.active ?? false);
  const [pdf, setPdf] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const mut = useMutation({ mutationFn: save, onSuccess: () => { toast.success(txt('Opgeslagen','Saved','خوندي شو')); onDone(); }, onError: (error) => {const message = error instanceof Error ? error.message : txt('Opslaan mislukt','Save failed','خوندي کول ناکام شول');setSaveError(message);toast.error(message);} });
  const busy = reading || mut.isPending;
  return <form className="space-y-4" onSubmit={async (e) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (busy) return;
    setSaveError('');
    setReading(true);
    try {
      let upload;
      if (digital && pdf) {
        const bytes = new Uint8Array(await pdf.arrayBuffer());
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        upload = { name: pdf.name, base64: btoa(binary) };
      }
      mut.mutate({ data: { shopId, ...(product ? { id: product.id } : {}), name: String(f.get('name') ?? ''), description: String(f.get('description') ?? ''), price_cents: Math.round(Number(f.get('price')) * 100), category: String(f.get('category') ?? ''), image_url: String(f.get('image') ?? ''), is_digital: digital, is_affiliate: affiliate, affiliate_url: String(f.get('affiliate') ?? ''), supplier: String(f.get('supplier') ?? ''), active, download_url: digital ? String(f.get('download') ?? '') : '', ...(upload ? { pdf: upload } : {}), ...(librarySource ? { library: { id: librarySource.product.id, language: librarySource.language } } : {}) } });
    } catch { const message=txt('Bestand lezen mislukt','Could not read the file','د فایل لوستل ناکام شول');setSaveError(message);toast.error(message); }
    finally { setReading(false); }
  }}>
    <div><Label htmlFor="p-name">{t.name}</Label><Input id="p-name" name="name" defaultValue={product?.name ?? (librarySource ? `${librarySource.product.title.slice(0, 180)} (${librarySource.language.toUpperCase()})` : '')} readOnly={!!librarySource} required maxLength={200} /></div>
    <div><Label htmlFor="p-desc">{txt('Beschrijving','Description','تفصیل')}</Label><Textarea id="p-desc" name="description" defaultValue={product?.description ?? librarySource?.product.description.slice(0, 2000) ?? ''} rows={3} /></div>
    <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="p-price">{txt('Prijs (€)','Price (€)','بیه (€)')}</Label><Input id="p-price" name="price" type="number" min="0" step="0.01" defaultValue={(product?.price_cents ?? (librarySource ? libraryPrice(librarySource.product.original_price) : 0)) / 100} readOnly={!!librarySource} required /></div><div><Label htmlFor="p-cat">{txt('Categorie','Category','کټګوري')}</Label><Input id="p-cat" name="category" defaultValue={product?.category ?? (librarySource ? 'Bibliotheek' : '')} /></div></div>
    <div><Label htmlFor="p-image">{txt('Afbeelding URL','Image URL','د انځور URL')}</Label><Input id="p-image" name="image" defaultValue={product?.image_url ?? ''} placeholder="https://…" /></div>
    <div className="setting-row"><Label htmlFor="p-active">{txt('Zichtbaar in winkel','Visible in shop','په دوکان کې ښکاره')}</Label><Switch id="p-active" checked={active} disabled={!digital&&!affiliate&&(!product||!physicalPublishable(product))} onCheckedChange={setActive} /></div>
    {!digital&&product?.quality_reason&&<p className="text-sm text-muted-foreground">{product.quality_reason}</p>}
    <div className="setting-row"><Label htmlFor="p-digital">{t.digital}</Label><Switch id="p-digital" checked={digital} onCheckedChange={setDigital} /></div>
    {digital && <div className="space-y-2">
      <Label htmlFor="p-pdf">{txt('PDF uploaden','Upload PDF','PDF پورته کړئ')}</Label>
      <Input id="p-pdf" type="file" accept=".pdf,application/pdf" required={!!librarySource} disabled={busy || affiliate} onChange={e => {
        const file = e.target.files?.[0];
        if (!file) { setPdf(null); return; }
        if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf') || !file.size || file.size > MAX_PRODUCT_PDF_BYTES) {
          setPdf(null); e.target.value = ''; toast.error(txt('Kies een PDF van maximaal 20 MB.','Choose a PDF up to 20 MB.','تر ۲۰ MB پورې PDF غوره کړئ.')); return;
        }
        setPdf(file);
      }} />
      <p className="text-xs text-muted-foreground">{txt('Maximaal 20 MB. Het echte bestand wordt privé opgeslagen en na bevestigde betaling beschikbaar.','Up to 20 MB. The actual file is stored privately and becomes available after verified payment.','تر ۲۰ MB پورې. اصلي فایل شخصي ساتل کېږي او له تایید شوې تادیې وروسته ترلاسه کېږي.')}</p>
      <p role="status" className="text-sm">{pdf ? pdf.name : fileUrl && !fileUrl.startsWith('https://') ? txt('PDF opgeslagen','PDF stored','PDF خوندي شوی') : fileUrl ? txt('Bestaande downloadlink gekoppeld','Existing download link attached','پخوانی ډاونلوډ لینک تړل شوی') : txt('Nog geen PDF gekoppeld','No PDF attached yet','تر اوسه PDF نه دی تړل شوی')}</p>
      <details><summary className="cursor-pointer text-sm">{txt('Bestaande downloadlink (optioneel)','Existing download link (optional)','پخوانی ډاونلوډ لینک (اختیاري)')}</summary><Label htmlFor="p-file">{txt('Privé download-URL','Private download URL','شخصي ډاونلوډ URL')}</Label><Input id="p-file" name="download" defaultValue={fileUrl} disabled={!!pdf || busy} placeholder="https://…" /></details>
    </div>}
    <div className="setting-row"><Label htmlFor="p-affiliate">{txt('Affiliate-product','Affiliate product','شریک محصول')}</Label><Switch id="p-affiliate" checked={affiliate} onCheckedChange={setAffiliate} /></div>
    {affiliate && <div><Label htmlFor="p-partner">{txt('Partnerlink','Partner link','د شریک لینک')}</Label><Input id="p-partner" name="affiliate" defaultValue={product?.affiliate_url ?? ''} placeholder="https://…" required /><p className="mt-1 text-xs text-muted-foreground">Advertentie - via partnerlink</p></div>}
    <div><Label htmlFor="p-supplier">{txt('Leverancier','Supplier','عرضه کوونکی')}</Label><Input id="p-supplier" name="supplier" defaultValue={product?.supplier ?? ''} /></div>
    {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
    <Button type="submit" disabled={busy || (digital && !!pdf && affiliate)} className="w-full">{busy && <Loader2 className="animate-spin" />}{busy && pdf ? txt('PDF uploaden en opslaan…','Uploading and saving PDF…','PDF پورته او خوندي کېږي…') : t.save}</Button>
  </form>;
}
