import { createServerFn } from "@tanstack/react-start";
import { publicClient } from "./public.server";
import type { NetworkHit } from "./public.functions";
import { GIFT_BUDGET, GIFT_INTEREST, GIFT_WHO, giftScore, parseGiftSearch, type GiftSearch } from "./gifts";

const COLS =
  "id, shop_id, name, slug, description, price_cents, image_url, image_alt, category, is_digital, is_affiliate, affiliate_url, cj_origin, delivery_days, shop:shops!inner(slug, name, primary_color)";

/** Shop that is not part of the Winschoon network and must never be shown. */
const EXCLUDED_SHOP = "pootzijde";

async function candidates(words: readonly string[], search: GiftSearch, limit: number): Promise<NetworkHit[]> {
  if (words.length === 0) return [];
  const budget = GIFT_BUDGET[search.budget];
  const or = words.flatMap((w) => [`name.ilike.%${w}%`, `category.ilike.%${w}%`]).join(",");
  let q = publicClient().from("products").select(COLS)
    .eq("active", true)
    .neq("shop.slug", EXCLUDED_SHOP)
    .gte("price_cents", budget.min)
    .lte("price_cents", budget.max)
    .or(or)
    .limit(limit);
  if (search.soort === "fysiek") q = q.eq("is_digital", false);
  if (search.soort === "digitaal") q = q.eq("is_digital", true);
  const { data, error } = await q;
  if (error) throw new Error("Kon cadeaus niet laden");
  return (data ?? []) as unknown as NetworkHit[];
}

export const findGifts = createServerFn({ method: "GET" })
  .inputValidator((d) => parseGiftSearch((d && typeof d === "object" ? d : {}) as Record<string, unknown>))
  .handler(async ({ data }): Promise<{ hits: NetworkHit[] }> => {
    // Two small lookups (interest and recipient) so neither crowds the other out of the row limit.
    const [byInterest, byWho] = await Promise.all([
      candidates(GIFT_INTEREST[data.interesse].words, data, 400),
      candidates(GIFT_WHO[data.voor].words, data, 200),
    ]);
    const seenId = new Set<string>();
    const seenName = new Set<string>();
    const ranked = [...byInterest, ...byWho]
      .filter((p) => p.shop.slug !== EXCLUDED_SHOP && !seenId.has(p.id) && seenId.add(p.id))
      .map((p) => ({ p, s: giftScore(`${p.name} ${p.category ?? ""}`, data) + (p.image_url ? 0.5 : 0) }))
      .sort((a, b) => b.s - a.s || b.p.price_cents - a.p.price_cents)
      .filter(({ p }) => {
        // The same product (e.g. the shared library or own print-on-demand items) lives in several shops.
        const key = p.name.trim().toLowerCase();
        if (seenName.has(key)) return false;
        seenName.add(key);
        return true;
      });
    return { hits: ranked.slice(0, 24).map(({ p }) => ({ ...p, description: null })) };
  });
