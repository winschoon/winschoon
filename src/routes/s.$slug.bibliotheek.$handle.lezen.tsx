import {createFileRoute} from '@tanstack/react-router';
import {LibraryPage} from '@/components/shop/LibraryPage';
import {libraryProductQuery,relatedQuery} from '@/lib/library-queries';
import {shopQuery} from '@/lib/queries';
import {shopHead} from '@/lib/shop-identity';
export const Route=createFileRoute('/s/$slug/bibliotheek/$handle/lezen')({validateSearch:(s:Record<string,unknown>):{mode:'read'|'listen'}=>({mode:s['mode']==='listen'?'listen':'read'}),loader:async({context,params})=>{const [p,s]=await Promise.all([context.queryClient.ensureQueryData(libraryProductQuery(params.handle)),context.queryClient.ensureQueryData(shopQuery(params.slug))]);await context.queryClient.ensureQueryData(relatedQuery(s.shop.id,p.product_type));return {product:p,shop:s.shop};},head:({loaderData:d})=>d?shopHead(d.shop,`Online lezen: ${d.product.title}`,`/bibliotheek/${d.product.handle}/lezen`,'Gratis lezen en luisteren wanneer beschikbaar, of een gratis voorproefje.'):{},component:Page});
function Page(){const {product,shop}=Route.useLoaderData();const {mode}=Route.useSearch();return <LibraryPage product={product} slug={shop.slug} shopId={shop.id} reading mode={mode}/>;}
