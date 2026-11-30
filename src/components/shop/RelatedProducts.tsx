import {useSuspenseQuery} from '@tanstack/react-query';
import {relatedQuery} from '@/lib/library-queries';
import {ProductCard} from './ProductCard';
import {useProductTranslations} from '@/lib/use-product-translations';
import {useLang} from '@/lib/i18n';
import {localizedText} from '@/lib/localized-text';
export function RelatedProducts({shopId,category}:{shopId:string;category:string|null}){
 const {lang}=useLang();const {data}=useSuspenseQuery(relatedQuery(shopId,category));const translate=useProductTranslations(data);if(!data.length) return null;
 return <section className="mt-14 border-t border-border pt-8"><h2 className="text-2xl font-bold">{localizedText(lang,'Ook in andere Winschoon-winkels','Also in other Winschoon shops','په نورو Winschoon پلورنځیو کې هم')}</h2><div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{data.map(p=><ProductCard key={p.id} product={translate(p)} shopSlug={p.shop.slug} color={p.shop.primary_color} shopName={p.shop.name}/>)}</div></section>;
}
