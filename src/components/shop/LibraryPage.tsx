import { zorgkastReadingFamilies } from '@/lib/zorgkast-readings';
import { ZorgkastReader } from './ZorgkastReader';
import { ZorgkastLibraryPage } from './ZorgkastLibraryPage';
import {Link} from '@tanstack/react-router';
import {Headphones} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {libraryPrice,libraryReadingSource,readUrlFor,libraryImages,isReadUrl,type LibraryProduct,type ReadLang} from '@/lib/library';
import {formatPrice} from '@/lib/format';
import {useLang} from '@/lib/i18n';
import {RelatedProducts} from './RelatedProducts';
import {LibraryAccess} from './LibraryAccess';
import {ReadAlongPlayer} from './ReadAlongPlayer';
import {LibraryDownloadButton} from './LibraryDownloadButton';
function Price({p}:{p:LibraryProduct}){return <div className="flex flex-wrap items-center gap-3"><strong className="text-2xl">{formatPrice(libraryPrice(p.original_price))}</strong></div>;}
export function LibraryPage({product:p,slug,shopId,reading=false,mode='read'}:{product:LibraryProduct;slug:string;shopId:string;reading?:boolean;mode?:'read'|'listen'}){
 const {lang,setLang}=useLang();const readLang:ReadLang=lang==='fa'?'nl':lang;const source = slug === 'zorgkast' ? null : libraryReadingSource(p, readLang);
 const readUrl = slug === 'zorgkast' ? readUrlFor(p, readLang) : source?.url;
 const images = libraryImages(p.images);
 const own = p[`read_url_${readLang}`];
 const effectiveLanguage = source?.language ?? (own && isReadUrl(own) ? readLang : readUrl ? 'nl' : null);
 const languages: [ReadLang,string][]=[['nl','Nederlands'],['en','English'],['ps','پښتو']];
 if(slug==='zorgkast'&&reading&&zorgkastReadingFamilies(p.title).length)return <ZorgkastReader product={p}/>;
 if(slug==='zorgkast'&&!reading)return <ZorgkastLibraryPage product={p}/>;
 return <main className="mx-auto max-w-6xl px-4 py-10"><Link to="/s/$slug" params={{slug}} className="text-sm text-muted-foreground">← Terug naar de winkel</Link>{reading?<article className="mt-6"><p className="flex items-center gap-2 text-sm font-semibold text-primary">{mode==='listen'&&<Headphones className="h-4 w-4"/>}Bibliotheek · Gratis {mode==='listen'?'luisteren':'lezen'}</p><h1 className="mt-2 text-3xl font-bold">{p.title}</h1><div className="mt-5 flex flex-wrap gap-2" aria-label="Lees- en luistertaal">{languages.map(([l,label])=>{const url=p[`read_url_${l}`];return <Button key={l} size="sm" variant={effectiveLanguage===l?'default':'outline'} aria-pressed={effectiveLanguage===l} disabled={!url||!isReadUrl(url)} onClick={()=>setLang(l)}>{label}</Button>;})}</div>{readUrl?<><ReadAlongPlayer key={`${p.id}:${effectiveLanguage}`} productId={p.id} language={effectiveLanguage??readLang} pageUrl={readUrl}/><div className="mt-6 flex flex-wrap items-center gap-4"><Price p={p}/><LibraryDownloadButton product={p} slug={slug}/></div></>:<div className="mx-auto mt-6 max-w-3xl"><p className="border-l-2 border-primary bg-secondary p-4 text-sm">Gratis voorproefje. De volledige lees- en luisterversie is nog niet beschikbaar.</p>{mode==='listen'&&<p role="status" className="mt-4 font-medium">Stem komt binnenkort</p>}<p className="mt-6 whitespace-pre-wrap leading-relaxed">{p.description}</p><div className="mt-8 space-y-6">{images.map((_,i)=><img key={i} src={`/api/public/library-image/${p.id}?n=${i}`} alt={`${p.title} pagina ${i+1}`} loading={i?'lazy':'eager'} decoding="async" width={900} height={900} className="w-full rounded-lg border border-border"/>)}</div><div className="mt-8 flex flex-wrap items-center gap-4"><Price p={p}/><LibraryDownloadButton product={p} slug={slug}/></div></div>}</article>:<div className="mt-8 grid gap-8 md:grid-cols-2">{p.image&&<img src={`/api/public/library-image/${p.id}`} alt={p.title} width={600} height={600} decoding="async" className="aspect-square w-full rounded-lg object-cover"/>}<div><p className="text-sm text-muted-foreground">Bibliotheek</p><h1 className="mt-2 text-3xl font-bold">{p.title}</h1><p className="mt-5 line-clamp-[12] whitespace-pre-wrap leading-relaxed text-muted-foreground">{p.description}</p><div className="mt-6"><Price p={p}/></div><div className="mt-6 flex flex-wrap gap-3"><LibraryAccess product={p} slug={slug}/><LibraryDownloadButton product={p} slug={slug}/></div><p className="mt-3 text-sm text-muted-foreground">Kies de taal van je PDF. De download wordt na bevestigde betaling beschikbaar.</p></div></div>}<RelatedProducts shopId={shopId} category={p.product_type}/></main>;
}
