import { isZorgkastFrame } from '@/lib/zorgkast-frame';
import { ZorgkastFrame } from './ZorgkastFrame';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ProductCard } from './ProductCard';
import { shopQuery } from '@/lib/queries';
import { useLang } from '@/lib/i18n';
import { Editable } from './ShopEditor';
import { LibrarySection } from './LibrarySection';
import { NewsletterBlock } from './ShopGrowth';
import { libraryQuery } from '@/lib/library-queries';
import { collectionAssets } from '@/lib/collection-assets';
import { matchesShopCategory } from '@/lib/shop-menu';
import { useProductTranslations } from '@/lib/use-product-translations';
import { zorgkastText } from '@/lib/zorgkast';
import './zorgkast.css';
export function ShopHome({slug,cat}:{slug:string;cat?:string}) {
  const {t,lang}=useLang(); const {data:{shop,products}}=useSuspenseQuery(shopQuery(slug));const {data:library}=useSuspenseQuery(libraryQuery);
  const label=(text:string|null)=>slug==='zorgkast'?zorgkastText(text,lang):text;
  const list=cat?products.filter(p=>matchesShopCategory(shop.menu,cat,p.category)):products;
  const translate=useProductTranslations(list, { all: slug === 'zorgkast' });
  const frames=library.filter(p=>isZorgkastFrame(slug,p));
  const banner=shop.banner_url??collectionAssets[slug];
  return <main><Editable target={{kind:'banner'}} label="Banner aanpassen"><section className="shop-hero shop-signature-hero relative overflow-hidden">
    {banner&&<img src={banner} alt={`${shop.name} — ${shop.niche}`} width={1600} height={900} fetchPriority="high" decoding="async" className="shop-cover absolute inset-0 h-full w-full object-cover"/>}
    <div className="shop-cover-shade absolute inset-0"/>
    <div className="shop-hero-copy relative mx-auto w-full max-w-6xl px-5 sm:px-8"><Editable target={{kind:'text'}} label="Teksten aanpassen"><p className="shop-eyebrow text-sm font-semibold">{label(shop.niche)}</p><h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">{shop.name}</h1>{(shop.slogan||shop.about)&&<p className="mt-5 max-w-xl text-lg leading-relaxed">{label(shop.slogan||shop.about)}</p>}</Editable></div>
  </section></Editable>
  <section className="shop-assortment mx-auto max-w-6xl px-4 py-10"><h2 className="text-2xl font-bold">{cat?label(cat):t.products}</h2>{list.length===0?<p className="mt-6 text-muted-foreground">{t.noResults}</p>:<div className="shop-product-grid mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{list.map(p=><Editable key={p.id} target={{kind:'product',product:p}} label={`${p.name} aanpassen`}><ProductCard product={translate(p)} shopSlug={slug} color={shop.primary_color}/></Editable>)}</div>}</section>
  {frames.length>0&&(!cat||cat==='Overig')&&<section className="mx-auto max-w-6xl px-4 pb-10"><h2 className="text-2xl font-bold">{label('Overig')}</h2><div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">{frames.map(p=><ZorgkastFrame key={p.id} product={p}/>)}</div></section>}
  <NewsletterBlock shopId={shop.id} slug={slug}/><LibrarySection products={library} slug={slug}/></main>;
}
