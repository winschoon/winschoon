import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isPrivateProductPdf, sharedProductPdfFolder } from './product-pdf';

// Creates an embedded Stripe Checkout session for an existing open order; amount comes from the
// server-computed order total, never from the browser.
export const createOrderCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ orderId: z.string().uuid(), returnUrl: z.string().url().max(500), environment: z.enum(["sandbox", "live"]) }).parse(d))
  .handler(async ({ data }): Promise<{ clientSecret: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin.from("orders").select("id, shop_id, customer_email, total_cents, status, payment_verified_at, items").eq("id", data.orderId).maybeSingle();
    if (!order || order.status !== "nieuw" || order.payment_verified_at || order.total_cents < 50) return { error: "Deze bestelling kan niet (meer) betaald worden." };
    const { data: shop } = await supabaseAdmin.from("shops").select("name").eq("id", order.shop_id).maybeSingle();
    const ids = (order.items as { product_id: string; qty: number }[]).map((i) => i.product_id);
    const { data: products } = await supabaseAdmin.from("products").select("id, name").in("id", ids);
    const label = (order.items as { product_id: string; qty: number }[]).map((i) => `${i.qty}× ${products?.find((p) => p.id === i.product_id)?.name ?? "Product"}`).join(", ").slice(0, 250);
    const description = `${shop?.name ?? "Winschoon"}: ${label}`.slice(0, 300);
    try {
      const stripe = createStripeClient(data.environment);
      const session = await stripe.checkout.sessions.create({
        line_items: [{ price_data: { currency: "eur", product_data: { name: description }, unit_amount: order.total_cents }, quantity: 1 }],
        mode: "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer_email: order.customer_email,
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        payment_intent_data: { description, metadata: { orderId: order.id } },
      });
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

// Returns download links only for digital items of a live-verified paid order whose Stripe session matches.
export const getOrderDownloads = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ sessionId: z.string().regex(/^cs_(test|live)_[A-Za-z0-9]+$/).max(300) }).parse(d))
  .handler(async ({ data }): Promise<{ downloads: { name: string; url: string }[] }> => {
    const { createStripeClient } = await import("./stripe.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!data.sessionId.startsWith("cs_live_")) return { downloads: [] };
    let orderId: string | null = null;
    try {
      const s = await createStripeClient("live").checkout.sessions.retrieve(data.sessionId);
      if (s.livemode && s.payment_status === "paid") orderId = s.metadata?.["orderId"] ?? s.client_reference_id ?? null;
    } catch { return { downloads: [] }; }
    if (!orderId) return { downloads: [] };
    const { data: order } = await supabaseAdmin.from("orders").select("id, shop_id, status, payment_verified_at, items").eq("id", orderId).maybeSingle();
    if (!order || order.status !== "betaald" || !order.payment_verified_at) return { downloads: [] };
    const ids = (order.items as { product_id: string }[]).map((i) => i.product_id);
    const { data: products } = await supabaseAdmin.from("products").select("id, name, download_url").eq("shop_id", order.shop_id).eq("is_digital", true).in("id", ids);
    const { data: files } = await supabaseAdmin.from("product_files").select("product_id, url").eq("shop_id", order.shop_id).in("product_id", ids);
    const downloads: { name: string; url: string }[] = [];
    // Shared library PDFs live in one shop's folder; they may be delivered by any shop of the same owner.
    const { data: orderShop } = await supabaseAdmin.from("shops").select("owner_id").eq("id", order.shop_id).maybeSingle();
    const ownerCache = new Map<string, boolean>();
    const sameOwnerFolder = async (folder: string) => {
      if (!orderShop?.owner_id) return false;
      if (!ownerCache.has(folder)) { const { data: s } = await supabaseAdmin.from("shops").select("owner_id").eq("id", folder).maybeSingle(); ownerCache.set(folder, s?.owner_id === orderShop.owner_id); }
      return ownerCache.get(folder) === true;
    };
    const sign = async (path: string, name: string) => {
      const { data: signed, error } = await supabaseAdmin.storage.from('shop-media').createSignedUrl(path, 300, { download: `${name.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 100) || 'download'}.pdf` });
      return !error && signed?.signedUrl ? signed.signedUrl : null;
    };
    for (const p of products ?? []) {
      const candidates = [...(files ?? []).filter(f => f.product_id === p.id).map(f => f.url), p.download_url ?? ''].filter(Boolean);
      let url: string | null = null;
      for (const file of candidates) {
        if (isPrivateProductPdf(file, order.shop_id)) url = await sign(file, p.name);
        else { const folder = sharedProductPdfFolder(file); if (folder && await sameOwnerFolder(folder)) url = await sign(file, p.name); }
        if (url) break;
      }
      if (!url) url = candidates.find(f => f.startsWith('https://')) ?? null;
      if (url) downloads.push({ name: p.name, url });
    }
    return { downloads };
  });
