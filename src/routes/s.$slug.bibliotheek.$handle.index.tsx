import { isZorgkastFrame } from '@/lib/zorgkast-frame';
import {createFileRoute} from '@tanstack/react-router';
import {LibraryPage} from '@/components/shop/LibraryPage';
import {libraryProductQuery,relatedQuery} from '@/lib/library-queries';
import {shopQuery} from '@/lib/queries';
import {shopHead} from '@/lib/shop-identity';
import {productSchema} from '@/lib/product-schema';
import {libraryPrice} from '@/lib/library';
export const Route=createFileRoute('/s/$slug/bibliotheek/$handle/')({loader:async({context,params})=>{const [p,s]=await Promise.all([context.queryClient.ensureQueryData(libraryProductQuery(params.handle)),context.queryClient.ensureQueryData(shopQuery(params.slug))]);await context.queryClient.ensureQueryData(relatedQuery(s.shop.id,p.product_type));return {product:p,shop:s.shop};},head:({loaderData:d})=>{if(!d)return {};const identity=shopHead(d.shop,d.product.title,`/bibliotheek/${d.product.handle}`,d.product.description.slice(0,180));return {...identity,scripts:[...identity.scripts,{type:'application/ld+json',children:JSON.stringify(productSchema(d.shop,{id:d.product.id,slug:d.product.handle,name:d.product.title,description:d.product.description,price_cents:libraryPrice(d.product.original_price),image_url:d.product.image?`/api/public/library-image/${d.product.id}`:null,category:isZorgkastFrame(d.shop.slug,d.product)?'Fysiek product':d.product.product_type,is_digital:!isZorgkastFrame(d.shop.slug,d.product)},`/bibliotheek/${d.product.handle}`))}]};},component:Page});
function Page(){const {product,shop}=Route.useLoaderData();return <LibraryPage product={product} slug={shop.slug} shopId={shop.id}/>;}
