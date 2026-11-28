import { queryOptions } from "@tanstack/react-query";
import { getHome, getPage, getShop, searchNetwork } from "./public.functions";

export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome() });
export const networkQuery = (q: string) => queryOptions({ queryKey: ["network", q], queryFn: () => searchNetwork({ data: { q } }) });
export const shopQuery = (slug: string) => queryOptions({ queryKey: ["shop", slug], queryFn: () => getShop({ data: { slug } }) });
export const pageQuery = (shopId: string, slug: string) => queryOptions({ queryKey: ["page", shopId, slug], queryFn: () => getPage({ data: { shopId, slug } }) });
