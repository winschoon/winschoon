import { isZorgkastFrame } from '@/lib/zorgkast-frame';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpen, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { libraryPrice, type LibraryProduct } from '@/lib/library';
import { formatPrice } from '@/lib/format';
import { LibraryAccess } from './LibraryAccess';
import { LibraryDownloadButton } from './LibraryDownloadButton';
import { useLang } from '@/lib/i18n';
import { zorgkastText } from '@/lib/zorgkast';
export function LibraryCard({product:p,slug}:{product:LibraryProduct;slug:string}) {
 return <article className="min-w-0"><Link to="/s/$slug/bibliotheek/$handle" params={{slug,handle:p.handle}} className="group block"><div className="relative aspect-square overflow-hidden rounded-lg bg-secondary">{p.image ? <img src={`/api/public/library-image/${p.id}`} alt={p.title} loading="lazy" decoding="async" width={600} height={600} className="h-full w-full object-cover"/> : <BookOpen className="m-auto h-full w-12 text-muted-foreground"/>}</div><p className="mt-2 line-clamp-2 font-semibold group-hover:underline">{p.title}</p></Link><div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><strong>{formatPrice(libraryPrice(p.original_price))}</strong></div><div className="mt-3 flex flex-col gap-2"><LibraryAccess product={p} slug={slug} small/><LibraryDownloadButton product={p} slug={slug} small/></div></article>;
}
export function LibrarySection({products,slug,compact=false}:{products:LibraryProduct[];slug:string;compact?:boolean}){
 const {lang}=useLang();const text=(value:string)=>slug==='zorgkast'?zorgkastText(value,lang):value;
 const [q,setQ]=useState('');const [shown,setShown]=useState(12);
 const books=products.filter(p=>!isZorgkastFrame(slug,p));
 const filtered=books.filter(p=>`${p.title} ${p.description} ${p.product_type}`.toLowerCase().includes(q.toLowerCase()));
 return <section id="bibliotheek" className="mx-auto max-w-6xl border-t border-border px-4 py-10"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="flex items-center gap-2 text-2xl font-bold"><BookOpen/>{text('Bibliotheek')} <span className="text-sm font-normal text-muted-foreground">{books.length}</span></h2>{!compact&&<div className="relative w-full sm:w-72"><Search className="absolute start-3 top-3 h-4 w-4 text-muted-foreground"/><Input aria-label={text('Zoek in bibliotheek')} placeholder={text('Zoek een boek of planner…')} className="ps-9" value={q} onChange={e=>{setQ(e.target.value);setShown(12);}}/></div>}</div>{!filtered.length?<p className="mt-6 text-muted-foreground">{text('Geen bibliotheekproducten gevonden.')}</p>:<div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{filtered.slice(0,shown).map(p=><LibraryCard key={p.id} product={p} slug={slug}/>)}</div>}{filtered.length>shown&&<Button variant="outline" className="mt-8" onClick={()=>setShown(n=>n+24)}>{text('Meer boeken')} ({filtered.length-shown})</Button>}</section>;
}
