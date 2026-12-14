import { queryOptions } from "@tanstack/react-query";
import { findGifts } from "./gifts.functions";
import type { GiftSearch } from "./gifts";

export const giftsQuery = (s: GiftSearch) => queryOptions({ queryKey: ["gifts", s], queryFn: () => findGifts({ data: s }) });
