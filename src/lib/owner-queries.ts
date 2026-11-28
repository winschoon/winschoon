import { queryOptions } from "@tanstack/react-query";
import { adminOverview, getOwnerShop, myShops } from "./owner.functions";

export const myShopsQuery = queryOptions({ queryKey: ["my-shops"], queryFn: () => myShops() });
export const ownerShopQuery = (shopId: string) => queryOptions({ queryKey: ["owner-shop", shopId], queryFn: () => getOwnerShop({ data: { shopId } }) });
export const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => adminOverview() });
