import {createFileRoute} from '@tanstack/react-router';
import {LibraryPage} from '@/components/shop/LibraryPage';
import {libraryProductQuery,relatedQuery} from '@/lib/library-queries';
import {shopQuery} from '@/lib/queries';
import {shopHead} from '@/lib/shop-identity';
export const Route=createFileRoute('/s/$slug/bibliotheek/$handle/lezen')({loader:async({context,params})=>{const [p,s]=await Promise.all([context.queryClient.ensureQueryData(libraryProductQuery(params.handle)),context.queryClient.ensureQueryData(shopQuery(params.slug))]);await context.queryClient.ensureQueryData(relatedQuery(s.shop.id,p.product_type));return {product:p,shop:s.shop};},head:({loaderData:d})=>d?shopHead(d.shop,`Online lezen: ${d.product.title}`,`/bibliotheek/${d.product.handle}/lezen`,d.product.reading_content?'Lees dit boek gratis online.':'Leesversie nog niet beschikbaar.'):{},component:Page});
function Page(){const {product,shop}=Route.useLoaderData();return <LibraryPage product={product} slug={shop.slug} shopId={shop.id} reading/>;}
