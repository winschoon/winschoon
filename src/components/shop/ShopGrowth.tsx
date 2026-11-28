import { useState } from 'react';
import { useHydrated } from '@tanstack/react-router';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Gift, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { subscribeNewsletter, submitReview } from '@/lib/growth.functions';
import { publicAppsQuery, reviewsQuery } from '@/lib/growth-queries';
export function usePublicApps(shopId: string) {
  const hydrated = useHydrated();
  const result = useQuery(publicAppsQuery(shopId));
  // Persisted client query data must not insert checkout fields during hydration.
  return hydrated ? result.data ?? {} : {};
}
export function NewsletterBlock({ shopId, slug }: { shopId: string; slug: string }) {
  const apps = usePublicApps(shopId); const sub = useServerFn(subscribeNewsletter); const [email, setEmail] = useState('');
  const mut = useMutation({ mutationFn: sub });
  if (!apps['newsletter']) return null;
  return <section className="mx-auto max-w-6xl px-4 py-10"><div className="grid gap-6 rounded-xl bg-secondary p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-10"><div className="min-w-0"><h2 className="flex items-center gap-2 text-2xl font-bold"><Gift className="shrink-0" />Gratis cadeau: lees onze boeken gratis</h2><p className="mt-2 text-muted-foreground">Schrijf je in voor de nieuwsbrief en lees direct een boek uit onze bibliotheek, gratis online.</p></div>{mut.data?.ok ? <div role="status" className="space-y-2"><p className="font-semibold">Bedankt voor je inschrijving!</p><Button asChild><a href={`/s/${slug}#bibliotheek`}>Kies je gratis boek</a></Button></div> : <form className="flex flex-col gap-2 sm:w-80" onSubmit={e => { e.preventDefault(); mut.mutate({ data: { shopId, email } }); }}><Label htmlFor="nl-email">E-mailadres</Label><Input id="nl-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /><Button type="submit" disabled={mut.isPending}>Inschrijven en gratis lezen</Button>{mut.data?.ok === false && <p className="text-sm text-destructive">Inschrijven mislukt. Probeer opnieuw.</p>}</form>}</div></section>;
}
export function Stars({ n }: { n: number }) { return <span aria-label={`${n} van 5 sterren`} className="inline-flex">{[1,2,3,4,5].map(i => <Star key={i} className={`h-4 w-4 ${i <= n ? 'fill-current text-amber-500' : 'text-muted-foreground'}`} />)}</span>; }
export function ProductReviews({ shopId, productId }: { shopId: string; productId: string }) {
  const apps = usePublicApps(shopId); const { data: reviews = [] } = useQuery({ ...reviewsQuery(productId), enabled: !!apps['reviews'] });
  const send = useServerFn(submitReview); const [rating, setRating] = useState(5); const mut = useMutation({ mutationFn: send });
  if (!apps['reviews']) return null;
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  return <section className="mt-12 border-t border-border pt-8"><h2 className="text-2xl font-bold">Reviews {reviews.length > 0 && <span className="ms-2 text-base font-normal"><Stars n={Math.round(avg)} /> {avg.toFixed(1)} ({reviews.length})</span>}</h2><div className="mt-4 space-y-4">{reviews.map(r => <article key={r.id} className="border-b border-border pb-3"><p className="font-semibold">{r.name} <Stars n={r.rating} /></p>{r.body && <p className="mt-1 text-muted-foreground">{r.body}</p>}</article>)}</div>
  {mut.data?.ok ? <p role="status" className="mt-4">Bedankt! Je review verschijnt na goedkeuring.</p> : <form className="mt-6 max-w-lg space-y-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); mut.mutate({ data: { shopId, productId, rating, name: String(f.get('name') ?? ''), body: String(f.get('body') ?? '') } }); }}><h3 className="font-bold">Schrijf een review</h3><div className="flex gap-1" role="radiogroup" aria-label="Beoordeling">{[1,2,3,4,5].map(i => <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} sterren`} onClick={() => setRating(i)}><Star className={`h-6 w-6 ${i <= rating ? 'fill-current text-amber-500' : 'text-muted-foreground'}`} /></button>)}</div><Label htmlFor="rv-name">Naam</Label><Input id="rv-name" name="name" required maxLength={80} /><Label htmlFor="rv-body">Je ervaring</Label><Textarea id="rv-body" name="body" maxLength={2000} /><Button type="submit" disabled={mut.isPending}>Review versturen</Button>{mut.data?.ok === false && <p className="text-sm text-destructive">Versturen mislukt.</p>}</form>}</section>;
}
export function ReferralShare({ slug, code }: { slug: string; code: string }) {
  const url = typeof window === 'undefined' ? '' : `${window.location.origin}/s/${slug}?ref=${code}`;
  return <div className="mt-4 rounded-lg border border-border p-4"><p className="font-semibold">Deel je persoonlijke link met vrienden</p><div className="mt-2 flex gap-2"><Input readOnly value={url} aria-label="Jouw deellink" /><Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(url)}>Kopieer</Button></div></div>;
}
