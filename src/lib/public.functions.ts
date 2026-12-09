import { getRequest } from "@tanstack/react-start/server";
import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { publicClient } from "./public.server";
import { cleanSearch } from "./format";
import { logoPack, type LogoPack } from './logo';

const SHOP_COLS =
  "id, slug, name, slogan, niche, about, language, theme, primary_color, accent_color, logo_svg, logo_url, logo_variants, menu, features, contact_email, is_demo, requested_domain, verified_domain, google_verification, title_template, banner_url, managed_by";
const PRODUCT_COLS =
  "id, shop_id, name, slug, description, price_cents, image_url, image_alt, seo_title, seo_description, category, is_digital, is_affiliate, affiliate_url, cj_origin, delivery_days";

export type PublicShop = {
  logo_variants: LogoPack | null;
  id: string; slug: string; name: string; slogan: string | null; niche: string | null; about: string | null;
  language: string; theme: string; primary_color: string; accent_color: string; logo_svg: string | null;
  logo_url: string | null; menu: string[]; features: Record<string, boolean | string[]>; contact_email: string | null; is_demo: boolean; requested_domain: string | null; verified_domain: string | null; google_verification: string | null; title_template: string; banner_url: string | null; managed_by: string | null;
};
export type PublicProduct = {
  id: string; shop_id: string; name: string; slug: string; description: string | null; price_cents: number;
  image_alt?: string | null; seo_title?: string | null; seo_description?: string | null; image_url: string | null; category: string | null; is_digital: boolean; is_affiliate: boolean; affiliate_url: string | null; cj_origin?: string | null; delivery_days?: number | null;
};
export type LibraryHit = { id: string; title: string; handle: string; product_type: string; original_price: number };
export type NetworkHit = PublicProduct & { shop: { slug: string; name: string; primary_color: string } };

function toShop(r: Record<string, unknown>): PublicShop {
  const menu = Array.isArray(r["menu"]) ? (r["menu"] as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const features: Record<string, boolean | string[]> = {};
  if (r["features"] && typeof r["features"] === "object") {
    for (const [key, value] of Object.entries(r["features"])) {
      if (typeof value === "boolean") features[key] = value;
      else if (Array.isArray(value)) features[key] = value.filter((v): v is string => typeof v === "string");
    }
  }
  return { ...(r as unknown as PublicShop), logo_variants: logoPack(r['logo_variants']), menu, features };
}

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const sb = publicClient();
  const { data, error } = await sb.from("shops").select(SHOP_COLS).order("is_demo", { ascending: false }).order("created_at").limit(24);
  if (error) throw new Error("Kon winkels niet laden");
  const hostname=new URL(getRequest().url).hostname;
  const {data:domain}=await sb.from('shops').select('slug').eq('verified_domain',hostname).maybeSingle();
  return { shops: (data ?? []).map((r) => toShop(r as Record<string, unknown>)), domainShop:domain?.slug??null };
});


/** Read every active catalogue page; Supabase limits each response to 1,000 rows. */
async function listShopProducts(sb: ReturnType<typeof publicClient>, shopId: string): Promise<PublicProduct[]> {
  const products: PublicProduct[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await sb.from("products").select(PRODUCT_COLS)
      .eq("shop_id", shopId).eq("active", true)
      .order("created_at").order("id").range(start, start + 999);
    if (error) throw new Error("Kon producten niet laden");
    const batch = (data ?? []) as PublicProduct[];
    products.push(...batch);
    if (batch.length < 1000) return products;
  }
}

export const getShop = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(60) }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: shop } = await sb.from("shops").select(SHOP_COLS).eq("slug", data.slug).maybeSingle();
    if (!shop) throw notFound();
    const [products, { data: pages, error: pagesError }] = await Promise.all([
      listShopProducts(sb, shop.id),
      sb.from("pages").select("slug, title").eq("shop_id", shop.id).order("created_at"),
    ]);
    if (pagesError) throw new Error("Kon winkelpagina’s niet laden");
    return {
      shop: toShop(shop as Record<string, unknown>),
      // Lists only need a short description; the product page loads the full text via getShopProduct.
      products: ((products ?? []) as PublicProduct[]).map((p) => ({ ...p, description: shortText(p.description) })),
      pages: pages ?? [],
    };
  });

function shortText(t: string | null): string | null {
  if (!t) return t;
  const one = t.replace(/\s+/g, " ").trim();
  return one.length > 180 ? `${one.slice(0, 177).trimEnd()}…` : one;
}

// Light version of getShop for the shop layout and product pages: no product list,
// only the distinct categories the menu needs.
export const getShopShell = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(60) }).parse(d))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: shop } = await sb.from("shops").select(SHOP_COLS).eq("slug", data.slug).maybeSingle();
    if (!shop) throw notFound();
    const categories = new Set<string>();
    const shopId = (shop as { id: string }).id;
    const [catsResult, { data: pages, error: pagesError }] = await Promise.all([
      (async () => {
        for (let start = 0; ; start += 1000) {
          const { data: rows, error } = await sb.from("products").select("category").eq("shop_id", shopId).eq("active", true).range(start, start + 999);
          if (error) throw new Error("Kon categorieën niet laden");
          for (const r of rows ?? []) if (r.category) categories.add(r.category);
          if ((rows?.length ?? 0) < 1000) return;
        }
      })(),
      sb.from("pages").select("slug, title").eq("shop_id", shopId).order("created_at"),
    ]);
    void catsResult;
    if (pagesError) throw new Error("Kon winkelpagina’s niet laden");
    return { shop: toShop(shop as Record<string, unknown>), categories: [...categories], pages: pages ?? [] };
  });

export const getShopProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { data: product } = await publicClient().from("products").select(PRODUCT_COLS)
      .eq("shop_id", data.shopId).eq("slug", data.slug).eq("active", true).maybeSingle();
    if (!product) throw notFound();
    return product as PublicProduct;
  });

export const getPage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), slug: z.string().max(80) }).parse(d))
  .handler(async ({ data }) => {
    const { data: page } = await publicClient().from("pages").select("slug, title, body, seo_description, faq, related_product_ids").eq("shop_id", data.shopId).eq("slug", data.slug).maybeSingle();
    if (!page) throw notFound();
    return page;
  });

export const searchNetwork = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().max(120) }).parse(d))
  .handler(async ({ data }): Promise<{ hits: NetworkHit[]; shops: PublicShop[]; library: LibraryHit[] }> => {
    const q = cleanSearch(data.q);
    if (q.length < 2) return { hits: [], shops: [], library: [] };
    const sb = publicClient();
    const like = `%${q}%`;
    const [{ data: hits }, { data: shops }, { data: library }] = await Promise.all([
      sb.from("products")
        .select(`${PRODUCT_COLS}, shop:shops!inner(slug, name, primary_color)`)
        .eq("active", true)
        .or(`name.ilike.${like},description.ilike.${like},category.ilike.${like}`)
        .limit(48),
      sb.from("shops").select(SHOP_COLS).or(`name.ilike.${like},niche.ilike.${like},slogan.ilike.${like}`).limit(12),
      sb.from("library_products").select("id, title, handle, product_type, original_price").or(`title.ilike.${like},description.ilike.${like},product_type.ilike.${like}`).limit(24),
    ]);
    return {
      hits: (hits ?? []) as unknown as NetworkHit[],
      shops: (shops ?? []).map((r) => toShop(r as Record<string, unknown>)),
      library: (library ?? []).map((x) => ({ ...x, original_price: Number(x.original_price) })),
    };
  });

export const resolveShortLink = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ code: z.string().max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows } = await publicClient().rpc("resolve_short_link", { _code: data.code });
    const row = rows?.[0];
    if (!row) return null;
    return { shopSlug: row.shop_slug, productSlug: row.product_slug };
  });

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      shopId: z.string().uuid(),
      productId: z.string().uuid(),
      qty: z.number().int().min(1).max(99),
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(200),
      address: z.string().trim().max(500),
      discountCode: z.string().max(40).optional(),
      ref: z.string().regex(/^[a-f0-9]{10}$/).optional(),
      post: z.string().regex(/^[a-f0-9]{8}$/).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const id = crypto.randomUUID();
    const { error } = await publicClient().from("orders").insert({
      id,
      discount_code: data.discountCode?.trim() || null,
      ref_code: data.ref ?? null,
      post_code: data.post ?? null,
      shop_id: data.shopId,
      customer_name: data.name,
      customer_email: data.email,
      address: data.address,
      items: [{ product_id: data.productId, qty: data.qty }],
    });
    if (error) return { ok: false as const };
    // Read back only this new order's referral code and total with the server client.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: ref }, { data: order }] = await Promise.all([
      supabaseAdmin.from("referral_codes").select("code").eq("order_id", id).maybeSingle(),
      supabaseAdmin.from("orders").select("total_cents, discount_cents").eq("id", id).maybeSingle(),
    ]);
    return { ok: true as const, id, referral: ref?.code ?? null, total: order?.total_cents ?? null, discount: order?.discount_cents ?? 0 };
  });

export const sendSupport = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(200),
      message: z.string().trim().min(1).max(5000),
      website: z.string().max(200).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    // Honeypot: real visitors never fill the hidden "website" field; bots do.
    if (data.website) return { ok: true };
    const { website: _hp, ...row } = data;
    const { error } = await publicClient().from("support_messages").insert(row);
    return { ok: !error };
  });
