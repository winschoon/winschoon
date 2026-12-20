import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { PublicProduct } from '@/lib/public.functions';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ProductCard } from './ProductCard';
import { shopQuery } from '@/lib/queries';
import { useLang } from '@/lib/i18n';
import { Editable } from './ShopEditor';
import { LibrarySection } from './LibrarySection';
import { NewsletterBlock } from './ShopGrowth';
import { libraryQuery } from '@/lib/library-queries';
import { collectionAssets } from '@/lib/collection-assets';
import { matchesShopCategory, productsForShop } from '@/lib/shop-menu';
import { useProductTranslations } from '@/lib/use-product-translations';
import { zorgkastText } from '@/lib/zorgkast';
import './zorgkast.css';
export function ShopHome({slug,cat}:{slug:string;cat?:string}) {
  const {t,lang}=useLang(); const {data:{shop,products}}=useSuspenseQuery(shopQuery(slug));const {data:library}=useSuspenseQuery(libraryQuery);
  const label=(text:string|null)=>slug==='zorgkast'?zorgkastText(text,lang):text;
  const ownProducts=productsForShop(products,shop.id);
  const list=cat?ownProducts.filter(p=>matchesShopCategory(shop.menu,cat,p.category)):ownProducts;
  const banner=shop.banner_url??collectionAssets[slug];
  return <main><Editable target={{kind:'banner'}} label="Banner aanpassen"><section className="shop-hero shop-signature-hero relative overflow-hidden">
    {banner&&<img src={banner} alt={`${shop.name} — ${shop.niche}`} width={1600} height={900} fetchPriority="high" decoding="async" className="shop-cover absolute inset-0 h-full w-full object-cover"/>}
    <div className="shop-cover-shade absolute inset-0"/>
    <div className="shop-hero-copy relative mx-auto w-full max-w-6xl px-5 sm:px-8"><Editable target={{kind:'text'}} label="Teksten aanpassen"><p className="shop-eyebrow text-sm font-semibold">{label(shop.niche)}</p><h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">{shop.name}</h1>{(shop.slogan||shop.about)&&<p className="mt-5 max-w-xl text-lg leading-relaxed">{label(shop.slogan||shop.about)}</p>}</Editable></div>
  </section></Editable>
  <section className="shop-assortment mx-auto max-w-6xl px-4 py-10"><h2 className="text-2xl font-bold">{cat?label(cat):t.products}</h2>{list.length===0?<p className="mt-6 text-muted-foreground">{ownProducts.length===0?t.noShopProducts:t.noResults}</p>:<ShopProductGrid key={`${slug}:${cat??''}`} products={list} slug={slug} color={shop.primary_color}/>}</section>
  <NewsletterBlock shopId={shop.id} slug={slug}/>{ownProducts.length>0&&<LibrarySection products={library} slug={slug}/>}</main>;
}

function ShopProductGrid({products,slug,color}:{products:PublicProduct[];slug:string;color:string}) {
  const {lang}=useLang();
  const [shown,setShown]=useState(12);
  const visible=products.slice(0,shown);
  const translate=useProductTranslations(visible,{all:slug==='zorgkast'});
  const more={nl:'Meer producten',en:'More products',ps:'نور محصولات',fa:'محصولات بیشتر'}[lang];
  return <>
    <div id="shop-products" className="shop-product-grid mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {visible.map(p=><Editable key={p.id} target={{kind:'product',product:p}} label={`${p.name} aanpassen`}><ProductCard product={translate(p)} shopSlug={slug} color={color}/></Editable>)}
    </div>
    {shown<products.length&&<Button type="button" variant="outline" className="mt-8" aria-controls="shop-products" onClick={()=>setShown(count=>count+12)}>{more} ({products.length-shown})</Button>}
  </>;
}
