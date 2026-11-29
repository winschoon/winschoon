import { queryOptions } from '@tanstack/react-query';
import { getLibrary, getLibraryProduct, getRelated, getLibraryAudio } from './library.functions';
import { offlineCatalogue } from './offline-catalogue';
export const libraryQuery=queryOptions({queryKey:['library'],queryFn:()=>offlineCatalogue('library','all',()=>getLibrary())});
export const libraryProductQuery=(handle:string)=>queryOptions({queryKey:['library-product',handle],queryFn:()=>offlineCatalogue('library-product',handle,()=>getLibraryProduct({data:{handle}}))});
export const relatedQuery=(shopId:string,category:string|null)=>queryOptions({queryKey:['related',shopId,category],queryFn:()=>offlineCatalogue('related',`${shopId}:${category}`,()=>getRelated({data:{shopId,category}}))});
export const libraryAudioQuery=(id:string)=>queryOptions({queryKey:['library-audio',id],queryFn:()=>getLibraryAudio({data:{id}})});
