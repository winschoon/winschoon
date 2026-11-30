import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Sparkles, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ProductVisual } from '@/components/shop/ProductVisual';
import { ShopLogo } from '@/components/shop/ShopLogo';
import { aiImage, uploadShopImage } from '@/lib/owner.functions';
import { useLang } from '@/lib/i18n';
import { localizedText } from '@/lib/localized-text';
import type { ShopRow, ProductRow } from '@/lib/owner-types';
import { LogoStudio } from '@/components/shop/LogoStudio';

type Target = { type: 'logo' | 'product'; name: string; id?: string };
export function Studio({ shop, products, refresh }: { shop: ShopRow; products: ProductRow[]; refresh: () => void }) {
  const { t, lang } = useLang();
  const txt = (nl: string, en: string, ps: string) => localizedText(lang, nl, en, ps);
  const [target, setTarget] = useState<Target | null>(null); const [instruction, setInstruction] = useState('');
  const generate = useServerFn(aiImage); const upload = useServerFn(uploadShopImage);
  const onDone = () => { toast.success(txt('Afbeelding opgeslagen','Image saved','انځور خوندي شو')); setTarget(null); refresh(); };
  const mut = useMutation({ mutationFn: generate, onSuccess: (r) => { if (r.ok) onDone(); else toast.error(r.error); }, onError: () => toast.error(txt('Maken mislukt','Generation failed','جوړول ناکام شول')) });
  const up = useMutation({ mutationFn: upload, onSuccess: onDone, onError: () => toast.error(txt('Uploaden mislukt','Upload failed','پورته کول ناکام شول')) });
  const edit = (x: Target) => { setTarget(x); setInstruction(''); };
  return <section><h2 className="text-2xl font-bold">{t.studio}</h2><div className="mt-6 flex items-center gap-4 border-b border-border pb-6"><ShopLogo name={shop.name} logoUrl={shop.logo_url} logoSvg={shop.logo_svg} variants={shop.logo_variants} color={shop.primary_color} className="h-24 w-24" /><div><p className="font-semibold">{shop.name} · Logo</p><Button className="mt-2" size="sm" variant="outline" onClick={() => edit({ type: 'logo', name: shop.name })}><Pencil />{t.edit}</Button></div></div><div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">{products.map((p) => <article key={p.id}><ProductVisual name={p.name} imageUrl={p.image_url} color={shop.primary_color} digital={p.is_digital} /><p className="mt-2 line-clamp-2 text-sm font-semibold">{p.name}</p><Button className="mt-2 w-full" size="sm" variant="outline" onClick={() => edit({ type: 'product', name: p.name, id: p.id })}><Pencil />{t.edit}</Button></article>)}</div>
    <Dialog open={!!target} onOpenChange={(o) => { if (!o && !mut.isPending && !up.isPending) setTarget(null); }}><DialogContent><DialogTitle>{t.edit} · {target?.name}</DialogTitle>{target?.type==='logo'?<LogoStudio shop={shop} done={onDone}/>:<><Label htmlFor="studio-prompt">{txt('Wat wil je veranderen?','What would you like to change?','څه بدلول غواړئ؟')}</Label><Textarea id="studio-prompt" value={instruction} onChange={(e) => setInstruction(e.target.value)} maxLength={500} placeholder={txt('Bijvoorbeeld: lichte achtergrond, warm licht','For example: light background, warm light','د بېلګې په توګه: روښانه شالید، تود رڼا')} /><Button disabled={mut.isPending || up.isPending} onClick={() => { if (target) mut.mutate({ data: { shopId: shop.id, target: target.type, ...(target.id ? { productId: target.id } : {}), instruction } }); }}>{mut.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}{txt('Nieuwe versie met AI','New version with AI','د AI نوې بڼه')}</Button><div className="border-t border-border pt-4"><Label htmlFor="studio-upload">{txt('Of upload je eigen foto','Or upload your own image','یا خپل انځور پورته کړئ')}</Label><Input id="studio-upload" type="file" accept="image/png,image/jpeg,image/webp" disabled={up.isPending || mut.isPending} onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file || !target) return;
      if (file.size > 5 * 1024 * 1024) { toast.error('Max 5 MB'); return; }
      const bytes = new Uint8Array(await file.arrayBuffer()); let binary = ''; for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i] ?? 0);
      up.mutate({ data: { shopId: shop.id, target: target.type, ...(target.id ? { productId: target.id } : {}), mime: file.type, base64: btoa(binary) } });
    }} /></div></>}</DialogContent></Dialog>
  </section>;
}
