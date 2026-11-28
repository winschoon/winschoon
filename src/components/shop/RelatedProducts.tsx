import {useSuspenseQuery} from '@tanstack/react-query';
import {relatedQuery} from '@/lib/library-queries';
import {ProductCard} from './ProductCard';
export function RelatedProducts({shopId,category}:{shopId:string;category:string|null}){
 const {data}=useSuspenseQuery(relatedQuery(shopId,category));if(!data.length) return null;
 return <section className="mt-14 border-t border-border pt-8"><h2 className="text-2xl font-bold">Ook in andere Winschoon-winkels</h2><div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{data.map(p=><ProductCard key={p.id} product={p} shopSlug={p.shop.slug} color={p.shop.primary_color} shopName={p.shop.name}/>)}</div></section>;
}
