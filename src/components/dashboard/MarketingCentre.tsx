import { useState } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Sparkles, Facebook, Instagram, Youtube, Copy, Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { growthQuery } from '@/lib/growth-queries';
import { makeTodayPost, setShopApp, updatePost } from '@/lib/growth.functions';
import { formatPrice } from '@/lib/format';
import { trackedUrl } from '@/lib/growth';
import { svgDataUri } from '@/lib/format';
import { PostStudio } from './PostStudio';
import {savePostMedia} from '@/lib/social-media.functions';
import type { ShopRow } from '@/lib/owner-types';
import { logoPack } from '@/lib/logo';
export function MarketingCentre({ shop }: { shop: ShopRow }) {
  const { data } = useSuspenseQuery(growthQuery(shop.id)); const qc = useQueryClient(); const refresh = () => qc.invalidateQueries({ queryKey: ['growth', shop.id] });
  const err = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Er ging iets mis');
  const social = data.shopApps.find(a => a.app_key === 'social'); const settings = social?.settings && typeof social.settings === 'object' && !Array.isArray(social.settings) ? social.settings : {}; const auto = settings['mode'] === 'auto';
  const setApp = useMutation({ mutationFn: useServerFn(setShopApp), onSuccess: () => { refresh(); toast.success('Opgeslagen'); }, onError: err });
  const make = useMutation({ mutationFn: useServerFn(makeTodayPost), onSuccess: (r: { ok: true } | { ok: false; error: string }) => { if (r.ok) { refresh(); toast.success('Post van vandaag gemaakt'); } else toast.error(r.error); }, onError: err });
  const save = useMutation({ mutationFn: useServerFn(updatePost), onSuccess: () => { refresh(); toast.success('Post opgeslagen'); }, onError: err });
  const storeMedia=useServerFn(savePostMedia);
  const encode=(blob:Blob)=>new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]??'');reader.onerror=()=>reject(new Error('Bestand lezen mislukt'));reader.readAsDataURL(blob);});
  const autoPost=data.posts.find(p=>p.source_import_day&&!p.video_path&&p.product)?.id;
  const [edits, setEdits] = useState<Record<string, string>>({});
  const base = typeof window === 'undefined' ? '' : `${window.location.origin}/s/${shop.slug}`;
  const logo = logoPack(shop.logo_variants)?.lockupLight ?? shop.logo_url ?? (shop.logo_svg ? svgDataUri(shop.logo_svg) : null);
  return <section className="space-y-8"><div><h2 className="flex items-center gap-2 text-2xl font-bold"><Megaphone />Marketingcentrum</h2><p className="mt-1 text-muted-foreground">Bewerk je post, download de foto of video en plaats hem zelf op Facebook, Instagram of YouTube.</p></div>
    <div><h3 className="font-bold">Accounts</h3><div className="mt-3 grid gap-3 sm:grid-cols-3">{[{ name: 'Facebook-pagina', Icon: Facebook, href: 'https://www.facebook.com/' }, { name: 'Instagram Business', Icon: Instagram, href: 'https://www.instagram.com/' }, { name: 'YouTube Studio', Icon: Youtube, href: 'https://studio.youtube.com/' }].map(({ name, Icon, href }) => <div key={name} className="app-item"><Icon className="h-6 w-6" /><p className="mt-2 font-semibold">{name}</p><p className="text-sm text-muted-foreground">Niet gekoppeld · handmatig plaatsen</p><Button asChild className="mt-2" size="sm" variant="outline"><a href={href} target="_blank" rel="noopener noreferrer">Openen</a></Button><p className="mt-1 text-xs text-muted-foreground">Download je media en plaats de post zelf. Er wordt niets automatisch gepubliceerd.</p></div>)}</div></div>
    <div className="app-item grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div className="min-w-0"><p className="font-semibold">Dagelijkse posts aan</p><p className="text-sm text-muted-foreground">Elke ochtend maakt de AI een nieuwe post voor je klaar.</p></div><Switch aria-label="Dagelijkse posts" checked={social?.enabled === true} onCheckedChange={v => setApp.mutate({ data: { shopId: shop.id, key: 'social', enabled: v, settings: { mode: auto ? 'auto' : 'approve' } } })} />
      <div className="min-w-0"><p className="font-semibold">Volledig automatisch</p><p className="text-sm text-muted-foreground">Uit: jij keurt elke post goed. Aan: posts worden direct goedgekeurd en gepubliceerd zodra je accounts gekoppeld zijn.</p></div><Switch aria-label="Volledig automatisch" checked={auto} disabled={!social?.enabled} onCheckedChange={v => setApp.mutate({ data: { shopId: shop.id, key: 'social', enabled: true, settings: { mode: v ? 'auto' : 'approve' } } })} /></div>
    <div><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Planner</h3><Button onClick={() => make.mutate({ data: { shopId: shop.id } })} disabled={make.isPending}><Sparkles className={make.isPending ? 'animate-pulse' : ''} />{make.isPending ? 'AI schrijft…' : 'Maak post van vandaag'}</Button></div>
      {data.posts.length === 0 ? <p className="mt-4 text-muted-foreground">Nog geen posts. Klik op “Maak post van vandaag”.</p> : <div className="mt-4 space-y-6">{data.posts.map(post => { const text = edits[post.id] ?? `${post.caption}\n\n${post.hashtags}`; const link = post.product ? trackedUrl(base, post.product.slug, post.track_code) : base; const savedVideo=data.media[post.id]?.video; return <article key={post.id} className="rounded-lg border border-border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{post.post_date} · {post.product?.name ?? 'Product verwijderd'}</p><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{post.status}</span></div>
        {post.scheduled_at&&<p className="mt-2 text-sm text-muted-foreground">Foto + video · gepland {new Date(post.scheduled_at).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})} · {post.video_path?'Media gereed':'Wacht op video'} · accounts nog niet gekoppeld</p>}
        {post.product && <div className="mt-3"><PostStudio name={post.product.name} price={formatPrice(post.product.price_cents)} image={post.product.image_url} logo={logo} color={shop.primary_color} shop={shop.name} caption={post.caption} autoRender={autoPost===post.id} {...(savedVideo?{savedVideo}: {})} onRendered={async(photo,video)=>{await storeMedia({data:{postId:post.id,photo:await encode(photo),video:await encode(video),videoMime:video.type.startsWith('video/mp4')?'video/mp4':'video/webm'}});refresh();}} /></div>}
        <Textarea className="mt-3" rows={5} aria-label="Posttekst" value={text} onChange={e => setEdits({ ...edits, [post.id]: e.target.value })} />
        <p className="mt-2 break-all text-xs text-muted-foreground">Link met meting: {link}</p>
        <p className="mt-3 text-xs text-muted-foreground">Kopieer eerst de tekst en link. Upload daarna zelf de gedownloade foto of video op het gekozen kanaal.</p><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(`${text}\n\n${link}`); toast.success('Tekst en link gekopieerd'); }}><Copy />Kopieer tekst + link</Button><Button asChild size="sm" variant="outline"><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer"><Facebook />Deel link op Facebook</a></Button><Button asChild size="sm" variant="outline"><a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer"><Instagram />Open Instagram</a></Button><Button asChild size="sm" variant="outline"><a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer"><Youtube />Open YouTube Studio</a></Button>{(['concept', 'goedgekeurd', 'gepubliceerd'] as const).map(s => <Button key={s} size="sm" variant={post.status === s ? 'default' : 'outline'} onClick={() => { const [cap, ...tags] = text.split('\n\n'); save.mutate({ data: { id: post.id, caption: cap ?? '', hashtags: tags.join(' ').trim(), status: s } }); }}>{s === 'concept' ? 'Concept' : s === 'goedgekeurd' ? 'Goedkeuren' : 'Zelf geplaatst'}</Button>)}</div></article>; })}</div>}</div>
  </section>;
}
