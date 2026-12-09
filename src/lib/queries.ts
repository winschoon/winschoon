import { queryOptions } from "@tanstack/react-query";
import { getHome, getPage, getShop, getShopProduct, getShopShell, searchNetwork } from "./public.functions";
import { offlineCatalogue } from './offline-catalogue';

export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome() });
export const networkQuery = (q: string) => queryOptions({ queryKey: ["network", q], queryFn: () => searchNetwork({ data: { q } }) });
export const shopQuery = (slug: string) => queryOptions({ queryKey: ["shop", slug], queryFn: () => offlineCatalogue('shop', slug, () => getShop({ data: { slug } })) });
export const shopShellQuery = (slug: string) => queryOptions({ queryKey: ["shop-shell", slug], queryFn: () => offlineCatalogue('shop-shell', slug, () => getShopShell({ data: { slug } })) });
export const shopProductQuery = (shopId: string, slug: string) => queryOptions({ queryKey: ["shop-product", shopId, slug], queryFn: () => offlineCatalogue('shop-product', `${shopId}:${slug}`, () => getShopProduct({ data: { shopId, slug } })) });
export const pageQuery = (shopId: string, slug: string) => queryOptions({ queryKey: ["page", shopId, slug], queryFn: () => offlineCatalogue('page', `${shopId}:${slug}`, () => getPage({ data: { shopId, slug } })) });
