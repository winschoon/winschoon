import {queryOptions} from '@tanstack/react-query';
import {getMarketplace,getMarketAccount} from './marketplace.functions';
export const marketplaceQuery=queryOptions({queryKey:['marketplace'],queryFn:()=>getMarketplace()});
export const marketAccountQuery=queryOptions({queryKey:['market-account'],queryFn:()=>getMarketAccount()});
