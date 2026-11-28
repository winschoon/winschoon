import { queryOptions } from '@tanstack/react-query';
import { getQualityMetrics } from './quality.functions';
export const qualityQuery=(shopId?:string)=>queryOptions({queryKey:['quality',shopId??'all'],queryFn:()=>getQualityMetrics({data:shopId?{shopId}:{}}),staleTime:30000,refetchInterval:60000});
