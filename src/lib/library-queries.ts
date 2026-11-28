import { queryOptions } from '@tanstack/react-query';
import { getLibrary, getLibraryProduct, getRelated } from './library.functions';
export const libraryQuery=queryOptions({queryKey:['library'],queryFn:()=>getLibrary()});
export const libraryProductQuery=(handle:string)=>queryOptions({queryKey:['library-product',handle],queryFn:()=>getLibraryProduct({data:{handle}})});
export const relatedQuery=(shopId:string,category:string|null)=>queryOptions({queryKey:['related',shopId,category],queryFn:()=>getRelated({data:{shopId,category}})});
