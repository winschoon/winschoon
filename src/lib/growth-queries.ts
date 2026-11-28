import { queryOptions } from '@tanstack/react-query';
import { getGrowth, getPublicApps, getResults, getReviews } from './growth.functions';
export const growthQuery = (shopId: string) => queryOptions({ queryKey: ['growth', shopId], queryFn: () => getGrowth({ data: { shopId } }) });
export const resultsQuery = (shopId: string) => queryOptions({ queryKey: ['results', shopId], queryFn: () => getResults({ data: { shopId } }) });
export const publicAppsQuery = (shopId: string) => queryOptions({ queryKey: ['public-apps', shopId], queryFn: () => getPublicApps({ data: { shopId } }) });
export const reviewsQuery = (productId: string) => queryOptions({ queryKey: ['reviews', productId], queryFn: () => getReviews({ data: { productId } }) });
