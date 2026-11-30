import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { savePage, deletePage } from '@/lib/owner.functions';
import { LEGAL_TEMPLATES } from '@/lib/legal-templates';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import type { PageRow, ShopRow } from '@/lib/owner-types';

export function PageManager({ shop, pages, refresh }: { shop: ShopRow; pages: PageRow[]; refresh: () => void }) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const [editing, setEditing] = useState<PageRow | 'new' | null>(null);
  const save = useServerFn(savePage); const remove = useServerFn(deletePage);
  const saveMut = useMutation({ mutationFn: save, onSuccess: () => { toast.success(txt('Pagina opgeslagen','Page saved','پاڼه خوندي شوه')); setEditing(null); refresh(); }, onError: () => toast.error(txt('Opslaan mislukt','Save failed','خوندي کول ناکام شول')) });
  const delMut = useMutation({ mutationFn: remove, onSuccess: refresh });
  const email = shop.contact_email || 'shop@winschoon.com';
  return <section><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">{t.pages}</h2><Button onClick={() => setEditing('new')}><Plus />{t.add}</Button></div>
    <div className="mt-5 flex flex-wrap gap-2">{LEGAL_TEMPLATES.map((tpl) => <Button key={tpl.slug} size="sm" variant="outline" disabled={saveMut.isPending} onClick={() => saveMut.mutate({ data: { shopId: shop.id, title: tpl.title, slug: tpl.slug, body: tpl.body(shop.name, email) } })}><FileText />{tpl.title}</Button>)}</div>
    <div className="mt-6 divide-y divide-border rounded-[var(--radius)] border border-border bg-card">{pages.map((p) => <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"><div className="min-w-0"><p className="truncate font-semibold">{p.title}</p><p className="truncate text-xs text-muted-foreground">/s/{shop.slug}/pagina/{p.slug}</p></div><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setEditing(p)}>{t.edit}</Button><Button size="icon" variant="ghost" aria-label={`${t.delete}: ${p.title}`} onClick={() => delMut.mutate({ data: { id: p.id } })}><Trash2 /></Button></div></div>)}</div>
    <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogTitle>{editing === 'new' ? t.add : t.edit}</DialogTitle>{editing && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); saveMut.mutate({ data: { shopId: shop.id, ...(editing !== 'new' ? { id: editing.id } : {}), title: String(f.get('title') ?? ''), slug: String(f.get('slug') ?? ''), body: String(f.get('body') ?? '') } }); }}><div><Label htmlFor="pg-title">{txt('Titel','Title','سرلیک')}</Label><Input id="pg-title" name="title" defaultValue={editing === 'new' ? '' : editing.title} required /></div><div><Label htmlFor="pg-slug">URL</Label><Input id="pg-slug" name="slug" defaultValue={editing === 'new' ? '' : editing.slug} /></div><div><Label htmlFor="pg-body">{txt('Tekst','Text','متن')}</Label><Textarea id="pg-body" name="body" rows={12} defaultValue={editing === 'new' ? '' : editing.body} /></div><Button type="submit" disabled={saveMut.isPending}>{t.save}</Button></form>}</DialogContent></Dialog>
  </section>;
}
