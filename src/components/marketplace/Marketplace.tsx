import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import {useSuspenseQuery,useMutation} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {Store,ArrowUpRight,MessageSquare,Users,Package,Euro} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Label} from '@/components/ui/label';
import {ShopLogo} from '@/components/shop/ShopLogo';
import {SiteHeader} from '@/components/site/SiteHeader';
import {SiteFooter} from '@/components/site/SiteFooter';
import {marketplaceQuery} from '@/lib/marketplace-queries';
import {contactSeller} from '@/lib/marketplace.functions';
import {useSessionUser} from '@/hooks/use-session';
import {formatPrice} from '@/lib/format';
import {shopAgeDays} from '@/lib/marketplace';
export function Marketplace(){
 const {data}=useSuspenseQuery(marketplaceQuery);const user=useSessionUser();const [contact,setContact]=useState<string|null>(null);const [message,setMessage]=useState('');
 const send=useMutation({mutationFn:useServerFn(contactSeller),onSuccess:()=>{toast.success('Je aanvraag is opgeslagen bij de verkoper.');setContact(null);setMessage('');},onError:e=>toast.error(e.message)});
 return <div className="min-h-screen bg-background"><SiteHeader/><main className="mx-auto max-w-6xl px-4 py-12"><div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8"><div><p className="mb-3 text-sm font-semibold text-muted-foreground">WINSCHOON / MARKT</p><h1 className="text-4xl font-bold">Webshops te koop</h1></div><Button asChild variant="outline"><Link to="/markt/beheer"><Store/>Mijn aanbod & aanvragen</Link></Button></div>
 <div className="my-7 flex flex-wrap gap-5 text-sm text-muted-foreground"><span>Bezoekers & omzet · afgelopen 90 dagen</span><span>Overdracht na platformgoedkeuring</span><span>Geen online betaling</span></div>
 {data.length===0?<div className="border-y border-border py-20 text-center"><Store className="mx-auto mb-4 h-10 w-10 text-muted-foreground"/><h2 className="text-2xl font-semibold">Nog geen winkels te koop</h2><Button asChild variant="outline" className="mt-6"><Link to="/markt/beheer">Winkel aanbieden</Link></Button></div>:<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{data.map(s=><article key={s.id} className="rounded-lg border border-border bg-card p-6"><div className="flex items-start justify-between gap-3"><ShopLogo name={s.name} color={s.primary_color} logoUrl={s.logo_url} logoSvg={s.logo_svg} variants={s.logo_variants} className="h-14 w-14"/><span className="text-xs text-muted-foreground">{shopAgeDays(s.created_at)} dagen</span></div><h2 className="mt-5 text-2xl font-bold">{s.name}</h2><p className="mt-1 text-sm text-muted-foreground">{s.niche}</p><p className="mt-4 line-clamp-3 text-sm">{s.summary}</p><dl className="mt-6 grid grid-cols-3 gap-2 border-y border-border py-4 text-sm"><div><Package className="mb-1 h-4 w-4 text-muted-foreground"/><dt>Producten</dt><dd className="font-semibold">{s.products}</dd></div><div><Users className="mb-1 h-4 w-4 text-muted-foreground"/><dt>Bezoekers</dt><dd className="font-semibold">{s.visitors_90}</dd></div><div><Euro className="mb-1 h-4 w-4 text-muted-foreground"/><dt>Omzet</dt><dd className="font-semibold">{formatPrice(s.revenue_90)}</dd></div></dl><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><strong className="text-xl">{formatPrice(s.asking_price_cents)}</strong><Button asChild variant="ghost" size="sm"><Link to="/s/$slug" params={{slug:s.slug}}>Bekijk winkel<ArrowUpRight/></Link></Button></div><Button className="mt-4 w-full" onClick={()=>setContact(contact===s.id?null:s.id)}><MessageSquare/>Contact verkoper</Button>{contact===s.id&&(user?<form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();send.mutate({data:{listingId:s.id,message}});}}><Label htmlFor={`message-${s.id}`}>Bericht aan de verkoper</Label><Textarea id={`message-${s.id}`} required minLength={10} maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)}/><Button type="submit" variant="outline" disabled={send.isPending}>{send.isPending?'Versturen…':'Verstuur aanvraag'}</Button></form>:<Button asChild variant="outline" className="mt-4 w-full"><Link to="/auth">Inloggen om contact op te nemen</Link></Button>)}</article>)}</div>}
 </main><SiteFooter/></div>;
}
