import {queryOptions} from '@tanstack/react-query';
import {getBatches} from './scaling.functions';
export const batchesQuery=queryOptions({queryKey:['shop-batches'],queryFn:()=>getBatches()});
