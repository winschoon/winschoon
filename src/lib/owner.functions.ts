import { createServerFn } from "@tanstack/react-start";
import { cleanTitle, composeDescription, shopPrice, templateTexts, cjPidFromUrl } from "./enrich";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { slugify } from "./format";
import { shopAccess } from "./shop-access";
import { isPrivateProductPdf, productPdfInput, MAX_PRODUCT_PDF_BYTES } from './product-pdf';
import { libraryPdfSlug, libraryPrice } from './library';
import { isPlatformOwner } from "./quality";
import type { Database } from "@/integrations/supabase/types";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const theme = z.enum(["modern", "warm", "minimal", "bold"]);
const lang = z.enum(["nl", "en", "ps", "fa"]);
const httpsUrl = z.string().trim().max(1000).refine((v) => v === "" || /^https:\/\//.test(v) || v.startsWith("/media/"), "https only");

export const myShops = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb=context.supabase;
    const {data:members}=await sb.from('shop_team').select('shop_id,role').eq('user_id',context.userId).not('accepted_at','is',null);
    const sharedIds=(members??[]).map(m=>m.shop_id);
    const {data:{user}}=await sb.auth.getUser();
    const {data:invitations}=await sb.from('shop_team').select('id,shop_id,role,expires_at').eq('email',user?.email?.toLowerCase()??'').is('accepted_at',null).gt('expires_at',new Date().toISOString());
    const { data, error } = await sb
      .from("shops").select("id, slug, name, slogan, primary_color, logo_svg, logo_url, logo_variants, theme, published, owner_id")
      .or(`owner_id.eq.${context.userId}${sharedIds.length?`,id.in.(${sharedIds.join(',')})`:''}`).order("created_at", { ascending: false });
    if (error) throw new Error("Kon winkels niet laden");
    const { data: roles } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    return { shops: (data ?? []).map(s=>({...s,role:s.owner_id===context.userId?"owner":members?.find(m=>m.shop_id===s.id)?.role??"viewer"})), invitations:invitations??[], isAdmin: isPlatformOwner(user?.email,(roles ?? []).some((r) => r.role === "admin"),!!user?.email_confirmed_at) };
  });

export const checkSlug = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ slug: z.string().max(60) }).parse(d))
  .handler(async ({ context, data }) => {
    const slug = slugify(data.slug);
    if (slug.length < 2) return { slug, available: false };
    const { data: row } = await context.supabase.from("shops").select("id").eq("slug", slug).maybeSingle();
    const reserved = ["admin", "api", "hulp", "zoeken", "dashboard", "auth", "media", "k", "s"].includes(slug);
    return { slug, available: !row && !reserved };
  });

export const createShopWithAI = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      name: z.string().trim().min(2).max(60),
      slug: z.string().max(60),
      niche: z.string().trim().min(2).max(120),
      language: lang,
      theme,
      primary: hex,
      accent: hex,
      googleVerification: z.string().trim().max(200).regex(/^[A-Za-z0-9_-]*$/).default(""),
      contactEmail: z.string().trim().email().max(200).or(z.literal("")).default(""),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: { user } } = await context.supabase.auth.getUser();
    const { count: platformShops } = await context.supabase.from('shops').select('id', { count: 'exact', head: true }).eq('owner_id', context.userId);
    if (user?.email?.toLowerCase() === 'shop@winschoon.com' && (platformShops ?? 0) >= 25) {
      return { ok: false as const, error: 'Je hebt het maximum van 25 winkels bereikt. Verwijder eerst een winkel of neem contact op.' };
    }
    const slug = slugify(data.slug || data.name);
    if (slug.length < 2) return { ok: false as const, error: "Ongeldige winkelnaam" };
    const { data: taken } = await context.supabase.from("shops").select("id").eq("slug", slug).maybeSingle();
    if (taken) return { ok: false as const, error: "Deze webadres is al in gebruik" };

    const { generateShopContent } = await import("./ai.server");
    let gen;
    try {
      gen = await generateShopContent({ name: data.name, niche: data.niche, language: data.language, primary: data.primary, accent: data.accent });
    } catch (e) {
      console.error("AI generation failed", e);
      return { ok: false as const, error: "De AI kon nu niets maken. Probeer het zo opnieuw." };
    }
    const { data: shop, error } = await context.supabase.from("shops").insert({
      owner_id: context.userId, slug, name: data.name, niche: data.niche, language: data.language, theme: data.theme,
      primary_color: data.primary, accent_color: data.accent, slogan: gen.slogan, about: gen.about,
      menu: gen.menu.slice(0, 8), logo_svg: gen.logo_svg || null,
      google_verification: data.googleVerification || null, contact_email: data.contactEmail || null,
      title_template: "{page} | {shop}",
    }).select("id").single();
    if (error || !shop) return { ok: false as const, error: "Winkel opslaan mislukt" };
    // No placeholder products without a supplier; the CJ autopilot fills the shop with real products.
    const { LEGAL_TEMPLATES, SETUP_PAGES } = await import("./legal-templates");
    const email = data.contactEmail || "shop@winschoon.com";
    await context.supabase.from("pages").insert([
      { shop_id: shop.id, slug: "over-ons", title: "Over ons", body: gen.about },
      ...LEGAL_TEMPLATES.map((t) => ({ shop_id: shop.id, slug: t.slug, title: t.title, body: t.body(data.name, email) })),
      ...SETUP_PAGES.map((t) => ({ shop_id: shop.id, slug: t.slug, title: t.title, body: t.body(data.name, email) })),
    ]);
    return { ok: true as const, shopId: shop.id, slug };
  });

export const getOwnerShop = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const { data: shop } = await sb.from("shops").select("*").eq("id", data.shopId).maybeSingle();
    const role=await shopAccess(sb,data.shopId);
    if (!shop) throw new Error("Geen toegang");
    const [products, orders, pages, links, files] = await Promise.all([
      sb.from("products").select("*").eq("shop_id", shop.id).or('supplier.is.null,supplier.neq.Vervangen demo').order("created_at"),
      sb.from("orders").select("*").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(200),
      sb.from("pages").select("*").eq("shop_id", shop.id).order("created_at"),
      sb.from("short_links").select("*").eq("shop_id", shop.id).order("created_at", { ascending: false }),
      sb.from("product_files").select("product_id, url").eq("shop_id", shop.id),
    ]);
    return {
      shop, role,
      products: products.data ?? [],
      orders: orders.data ?? [],
      pages: pages.data ?? [],
      links: links.data ?? [],
      files: files.data ?? [],
    };
  });

export const updateShop = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      shopId: z.string().uuid(),
      name: z.string().trim().min(2).max(60).optional(),
      slogan: z.string().max(200).optional(),
      about: z.string().max(4000).optional(),
      language: lang.optional(),
      theme: theme.optional(),
      primary_color: hex.optional(),
      accent_color: hex.optional(),
      contact_email: z.string().max(200).optional(),
      managed_by: z.string().trim().max(80).nullable().optional(),
      published: z.boolean().optional(),
      menu: z.array(z.string().max(40)).max(12).optional(),
      features: z.record(z.string(), z.union([z.boolean(), z.array(z.string().max(40)).max(10)])).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { shopId } = data;
    await shopAccess(context.supabase,shopId,data.published!==undefined||data.features!==undefined||data.contact_email!==undefined||data.managed_by!==undefined?'owner':'edit');
    const patch: Database['public']['Tables']['shops']['Update'] = {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.slogan !== undefined ? { slogan: data.slogan } : {}),
      ...(data.about !== undefined ? { about: data.about } : {}),
      ...(data.language !== undefined ? { language: data.language } : {}),
      ...(data.theme !== undefined ? { theme: data.theme } : {}),
      ...(data.primary_color !== undefined ? { primary_color: data.primary_color } : {}),
      ...(data.accent_color !== undefined ? { accent_color: data.accent_color } : {}),
      ...(data.contact_email !== undefined ? { contact_email: data.contact_email } : {}),
      ...(data.published !== undefined ? { published: data.published } : {}),
      ...(data.managed_by !== undefined ? { managed_by: data.managed_by || null } : {}),
      ...(data.menu !== undefined ? { menu: data.menu } : {}),
      ...(data.features !== undefined ? { features: data.features } : {}),
    };
    const { error } = await context.supabase.from("shops").update(patch).eq("id", shopId);
    if (error) throw new Error("Opslaan mislukt");
    return { ok: true };
  });

const productInput = z.object({
  shopId: z.string().uuid(),
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000),
  price_cents: z.number().int().min(0).max(10_000_000),
  category: z.string().max(60),
  image_url: httpsUrl,
  is_digital: z.boolean(),
  is_affiliate: z.boolean(),
  affiliate_url: httpsUrl,
  supplier: z.string().max(40),
  active: z.boolean(),
  download_url: z.string().trim().max(1000).refine(v => !v || /^https:\/\//.test(v) || /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/.test(v)),
  pdf: productPdfInput.optional(),
  library: z.object({ id: z.string().uuid(), language: z.enum(['nl', 'en', 'ps']) }).optional(),
});

export const addCjLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), url: z.string().trim().max(500) }).parse(d))
  .handler(async ({ context, data }) => {
    await shopAccess(context.supabase, data.shopId, 'edit');
    const pid = cjPidFromUrl(data.url);
    if (!pid) return { ok: false as const, reason: 'Geen geldige CJ Dropshipping-productlink' };
    const { importCjLink } = await import('./cj-worker.server');
    try { const r = await importCjLink(data.shopId, pid); return r.ok ? { ok: true as const, reason: '', pending: r.pending } : { ok: false as const, reason: r.reason }; } catch { return { ok: false as const, reason: 'CJ kon dit product nu niet leveren; probeer later opnieuw' }; }
  });

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => productInput.parse(d))
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const { shopId, download_url, pdf, library, ...rest } = data;
    let { id } = rest;
    const { id: _id, ...fields } = rest;
    await shopAccess(sb,shopId,'edit');
    let librarySlug: string | null = null;
    if (library) {
      if (!pdf || !fields.is_digital || fields.is_affiliate) throw new Error('Kies een PDF voor het bibliotheekproduct.');
      const { data: source, error } = await sb.from('library_products').select('id,title,description,original_price,image').eq('id', library.id).maybeSingle();
      if (error || !source) throw new Error('Bibliotheekproduct niet gevonden.');
      librarySlug = libraryPdfSlug(source.id, library.language);
      const { data: existing, error: existingError } = await sb.from('products').select('id').eq('shop_id', shopId).eq('slug', librarySlug).maybeSingle();
      if (existingError) throw new Error('Bestaande PDF controleren mislukt.');
      if (id && existing?.id !== id) throw new Error('Dit product hoort niet bij deze bibliotheekversie.');
      id = existing?.id ?? id;
      Object.assign(fields, {
        name: `${source.title.slice(0, 180)} (${library.language.toUpperCase()})`,
        description: source.description.slice(0, 2000), price_cents: libraryPrice(source.original_price),
        image_url: source.image || '', category: 'Bibliotheek', supplier: 'Winschoon bibliotheek',
      });
    }
    if (pdf && (!fields.is_digital || fields.is_affiliate)) throw new Error('Een PDF hoort bij een digitaal product zonder partnerlink.');
    if (id) {
      const { data: existing, error } = await sb.from('products').select('id').eq('id', id).eq('shop_id', shopId).maybeSingle();
      if (error || !existing) throw new Error('Geen toegang tot dit product.');
    }
    // Internal storage references may only be retained for their existing product.
    if (download_url && !download_url.startsWith('https://')) {
      if (!id || !isPrivateProductPdf(download_url, shopId)) throw new Error('Ongeldig PDF-bestand.');
      const { data: current, error } = await sb.from('product_files').select('url').eq('product_id', id).eq('shop_id', shopId).maybeSingle();
      if (error || current?.url !== download_url) throw new Error('Ongeldig PDF-bestand.');
    }
    const pdfBytes = pdf ? await (await import('./product-pdf.server')).validateProductPdf(pdf) : null;
    const row = {
      ...fields,
      image_url: fields.image_url || null,
      affiliate_url: fields.is_affiliate ? fields.affiliate_url || null : null,
      supplier: fields.supplier || null,
    };
    let productId = id;
    let uploadedPath: string | null = null;
    const uploadPdf = async () => {
      if (!pdfBytes) return;
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      // Bring the existing private bucket into line with this shop's advertised PDF limit.
      // No policy, MIME allowlist or public access change; image validators retain their own limits.
      if (shopId === '1f2d13a4-e62d-4c5f-9db1-20a61ca57002' && pdfBytes.length > 2 * 1024 * 1024) {
        const { data: bucket, error: bucketError } = await supabaseAdmin.storage.getBucket('shop-media');
        if (bucketError || !bucket || bucket.public) throw new Error('Private PDF-opslag controleren mislukt.');
        if (bucket.file_size_limit && bucket.file_size_limit < MAX_PRODUCT_PDF_BYTES) {
          const { error: limitError } = await supabaseAdmin.storage.updateBucket('shop-media', {
            public: false, fileSizeLimit: MAX_PRODUCT_PDF_BYTES,
            ...(bucket.allowed_mime_types ? { allowedMimeTypes: bucket.allowed_mime_types } : {}),
          });
          if (limitError) throw new Error('PDF-opslaglimiet herstellen mislukt. Je wijzigingen zijn nog niet opgeslagen.');
        }
      }
      uploadedPath = `${shopId}/${crypto.randomUUID()}.pdf`;
      const { error } = await supabaseAdmin.storage.from('shop-media').upload(uploadedPath, pdfBytes, { contentType: 'application/pdf', upsert: false });
      if (error) { uploadedPath = null; throw new Error(`PDF uploaden mislukt: ${error.message.slice(0, 200)}. Je wijzigingen zijn nog niet opgeslagen.`); }
    };
    const discardUpload = async () => {
      if (!uploadedPath) return;
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      await supabaseAdmin.storage.from('shop-media').remove([uploadedPath]);
    };
    if (id) {
      await uploadPdf();
      const { error } = await sb.from("products").update(row).eq("id", id).eq("shop_id", shopId);
      if (error) { await discardUpload(); throw new Error("Opslaan mislukt"); }
    } else {
      const physical = !fields.is_digital && !fields.is_affiliate;
      const { data: shopLang } = await sb.from('shops').select('language').eq('id', shopId).single();
      // Uploaded digital products already have owner-authored copy; do not spend AI credits rewriting it.
      const done = pdfBytes ? { name: fields.name, description: fields.description, pending: false }
        : await (await import('./enrich.server')).enrichText({ title: fields.name, supplierText: fields.description, physical, language: shopLang?.language ?? 'nl' });
      Object.assign(row, { name: done.name || fields.name, description: done.description, price_cents: library && shopId === '1f2d13a4-e62d-4c5f-9db1-20a61ca57002' ? fields.price_cents : shopPrice(fields.price_cents, physical), text_pending: done.pending });
      let slug = librarySlug || slugify(row.name) || "product";
      const { data: clash } = await sb.from("products").select("id").eq("shop_id", shopId).eq("slug", slug).maybeSingle();
      if (clash && librarySlug) { throw new Error('Deze taalversie bestaat al. Heropen het product.'); }
      if (clash) slug = `${slug}-${Date.now().toString(36)}`;
      await uploadPdf();
      // Do not publish a new PDF product before its private file is attached.
      const { data: created, error } = await sb.from("products").insert({ ...row, ...(pdfBytes ? { active: false } : {}), shop_id: shopId, slug }).select("id").single();
      if (error || !created) { await discardUpload(); throw new Error("Opslaan mislukt"); }
      productId = created.id;
    }
    if (productId) {
      if (uploadedPath) {
        const { error: linkError } = await sb.from('product_files').upsert({ product_id: productId, shop_id: shopId, url: uploadedPath });
        if (linkError) {
          await discardUpload();
          // A failed new attachment must not leave a duplicate product on retry.
          if (!id) await sb.from('products').delete().eq('id', productId).eq('shop_id', shopId);
          throw new Error('PDF koppelen mislukt. Het vorige bestand is behouden. Probeer opnieuw.');
        }
        if (!id && fields.active) {
          const { error } = await sb.from('products').update({ active: true }).eq('id', productId).eq('shop_id', shopId);
          if (error) throw new Error('PDF opgeslagen als concept. Open het product om het zichtbaar te maken.');
        }
      } else if (fields.is_digital && download_url) {
        const { error } = await sb.from("product_files").upsert({ product_id: productId, shop_id: shopId, url: download_url });
        if (error) throw new Error('PDF-koppeling opslaan mislukt.');
      } else {
        const { error } = await sb.from("product_files").delete().eq("product_id", productId).eq('shop_id', shopId);
        if (error) throw new Error('PDF-koppeling wijzigen mislukt.');
      }
    }
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const {data:record}=await context.supabase.from('products').select('shop_id').eq('id',data.id).maybeSingle();
    if(!record)throw new Error('Geen toegang');
    await shopAccess(context.supabase,record.shop_id,'edit');
    await context.supabase.from("products").delete().eq("id", data.id);
    return { ok: true };
  });

export const importProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      shopId: z.string().uuid(),
      rows: z.array(z.object({ name: z.string().min(1).max(200), description: z.string().max(2000), price_cents: z.number().int().min(0), category: z.string().max(60), image_url: z.string().max(1000) })).max(500),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: existing } = await context.supabase.from("products").select("slug").eq("shop_id", data.shopId);
    const used = new Set((existing ?? []).map((r) => r.slug));
    await shopAccess(context.supabase,data.shopId,'edit');
    const rows = data.rows.map((r) => {
      const base = slugify(r.name) || "product";
      let s = base; let n = 2;
      while (used.has(s)) s = `${base}-${n++}`;
      used.add(s);
      const name = cleanTitle(r.name) || r.name.slice(0, 100);
      return { shop_id: data.shopId, slug: s, name, description: composeDescription(templateTexts({ title: name, supplierText: r.description, physical: true })), text_pending: true, price_cents: shopPrice(r.price_cents, true), category: r.category || null, image_url: /^https:\/\//.test(r.image_url) ? r.image_url : null };
    });
    const { error } = await context.supabase.from("products").insert(rows);
    if (error) throw new Error("Import mislukt");
    return { count: rows.length };
  });

export const savePage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), id: z.string().uuid().optional(), title: z.string().trim().min(1).max(120), slug: z.string().max(80), body: z.string().max(20000) }).parse(d))
  .handler(async ({ context, data }) => {
    await shopAccess(context.supabase,data.shopId,'edit');
    const slug = slugify(data.slug || data.title) || "pagina";
    const sb = context.supabase;
    const res = data.id
      ? await sb.from("pages").update({ title: data.title, slug, body: data.body }).eq("id", data.id)
      : await sb.from("pages").upsert({ shop_id: data.shopId, title: data.title, slug, body: data.body }, { onConflict: "shop_id,slug" });
    if (res.error) throw new Error("Opslaan mislukt");
    return { ok: true };
  });

export const deletePage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const {data:record}=await context.supabase.from('pages').select('shop_id').eq('id',data.id).maybeSingle();
    if(!record)throw new Error('Geen toegang');
    await shopAccess(context.supabase,record.shop_id,'edit');
    await context.supabase.from("pages").delete().eq("id", data.id);
    return { ok: true };
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["nieuw", "betaald", "verzonden", "geannuleerd"]) }).parse(d))
  .handler(async ({ context, data }) => {
    const {data:record}=await context.supabase.from('orders').select('shop_id').eq('id',data.id).maybeSingle();
    if(!record)throw new Error('Geen toegang');
    await shopAccess(context.supabase,record.shop_id,'edit');
    await context.supabase.from("orders").update({ status: data.status }).eq("id", data.id);
    return { ok: true };
  });

export const createShortLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), productId: z.string().uuid(), code: z.string().regex(/^[a-zA-Z0-9_-]{3,32}$/).optional() }).parse(d))
  .handler(async ({ context, data }) => {
    await shopAccess(context.supabase,data.shopId,'edit');
    const code = data.code ?? Math.random().toString(36).slice(2, 8);
    const { error } = await context.supabase.from("short_links").insert({ code, shop_id: data.shopId, product_id: data.productId });
    if (error) return { ok: false as const, error: "Deze code bestaat al" };
    return { ok: true as const, code };
  });

export const deleteShortLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().max(40) }).parse(d))
  .handler(async ({ context, data }) => {
    const {data:record}=await context.supabase.from('short_links').select('shop_id').eq('code',data.code).maybeSingle();if(!record)throw new Error('Geen toegang');await shopAccess(context.supabase,record.shop_id,'edit');
    await context.supabase.from("short_links").delete().eq("code", data.code);
    return { ok: true };
  });

/** Photo/logo studio: generate a new image with AI and attach it to a product or the shop logo. */
export const aiImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      shopId: z.string().uuid(),
      target: z.enum(["logo", "product", "banner"]),
      productId: z.string().uuid().optional(),
      instruction: z.string().max(500),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const { data: shop } = await sb.from("shops").select("id, name, niche, primary_color, accent_color, owner_id").eq("id", data.shopId).maybeSingle();
    await shopAccess(sb,data.shopId,'edit');
    if (!shop) return { ok: false as const, error: "Geen toegang" };
    let prompt: string;
    let product: { id: string; name: string; description: string | null } | null = null;
    if (data.target === "product") {
      if (!data.productId) return { ok: false as const, error: "Product ontbreekt" };
      const { data: p } = await sb.from("products").select("id, name, description").eq("id", data.productId).eq("shop_id", shop.id).maybeSingle();
      if (!p) return { ok: false as const, error: "Product niet gevonden" };
      product = p;
      prompt = `Clean e-commerce product photo of "${p.name}" (${p.description ?? ""}) for a shop about ${shop.niche ?? "general goods"}. Soft natural light, simple background in a tint of ${shop.primary_color}. No text, no logos, no watermarks. ${data.instruction}`;
    } else if (data.target === "banner") {
      prompt = `Wide, inviting webshop banner photo for "${shop.name}" about ${shop.niche ?? "general goods"}, colours ${shop.primary_color} and ${shop.accent_color}. No text, logos or watermarks. ${data.instruction}`;
    } else {
      prompt = `Simple, modern flat vector logo for a webshop called "${shop.name}" about ${shop.niche ?? ""}. Colours ${shop.primary_color} and ${shop.accent_color}, plain white background, centered symbol, include the shop name in clean sans-serif. No other brand names. ${data.instruction}`;
    }
    const { generateImageJpeg } = await import("./ai.server");
    let bytes: Uint8Array;
    try {
      bytes = await generateImageJpeg(prompt);
    } catch (e) {
      console.error("Image generation failed", e);
      return { ok: false as const, error: "De AI kon nu geen afbeelding maken. Probeer het later opnieuw." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `${shop.id}/${crypto.randomUUID()}.jpg`;
    const up = await supabaseAdmin.storage.from("shop-media").upload(path, bytes, { contentType: "image/jpeg" });
    if (up.error) return { ok: false as const, error: "Uploaden mislukt" };
    const url = `/media/${path}`;
    if (product) await sb.from("products").update({ image_url: url }).eq("id", product.id);
    else await sb.from("shops").update(data.target === "banner" ? { banner_url: url } : { logo_url: url, logo_variants: null }).eq("id", shop.id);
    return { ok: true as const, url };
  });

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: isAdmin } = await sb.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: { user } } = await sb.auth.getUser();
    if (!isPlatformOwner(user?.email,isAdmin===true,!!user?.email_confirmed_at)) return { isAdmin: false as const };
    const [shops, products, orders, support] = await Promise.all([
      sb.from("shops").select("id, slug, name, published, is_demo, created_at, owner_id").order("created_at", { ascending: false }).limit(500),
      sb.from("products").select("id", { count: "exact", head: true }),
      sb.from("orders").select("id", { count: "exact", head: true }),
      sb.from("support_messages").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    return {
      isAdmin: true as const,
      shops: shops.data ?? [],
      productCount: products.count ?? 0,
      orderCount: orders.count ?? 0,
      support: support.data ?? [],
    };
  });

export const adminSetPublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), published: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Geen toegang");
    await context.supabase.from("shops").update({ published: data.published }).eq("id", data.shopId);
    return { ok: true };
  });

export const adminCloseSupport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await context.supabase.from("support_messages").update({ status: "gesloten" }).eq("id", data.id);
    return { ok: true };
  });

export const uploadShopImage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ shopId: z.string().uuid(), target: z.enum(['logo', 'product', 'banner']), productId: z.string().uuid().optional(), mime: z.enum(['image/png', 'image/jpeg', 'image/webp']), base64: z.string().max(7_000_000) }).parse(d))
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const { data: shop } = await sb.from('shops').select('id, owner_id').eq('id', data.shopId).maybeSingle();
    await shopAccess(sb,data.shopId,'edit');
    if (!shop) throw new Error('Forbidden');
    if (data.target === 'product') {
      const { data: p } = await sb.from('products').select('id').eq('id', data.productId ?? '').eq('shop_id', shop.id).maybeSingle();
      if (!p) throw new Error('Invalid product');
    }
    const binary = atob(data.base64);
    if (binary.length > 5 * 1024 * 1024) throw new Error('Max 5 MB');
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const isJpeg = bytes[0] === 255 && bytes[1] === 216;
    const isPng = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
    const isWebp = String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
    if (!(data.mime === 'image/jpeg' && isJpeg || data.mime === 'image/png' && isPng || data.mime === 'image/webp' && isWebp)) throw new Error('Invalid image');
    const ext = data.mime === 'image/jpeg' ? 'jpg' : data.mime === 'image/png' ? 'png' : 'webp';
    const path = `${shop.id}/${crypto.randomUUID()}.${ext}`;
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.storage.from('shop-media').upload(path, bytes, { contentType: data.mime });
    if (error) throw new Error('Upload failed');
    const url = `/media/${path}`;
    const result = data.target === 'product'
      ? await sb.from('products').update({ image_url: url }).eq('id', data.productId ?? '').eq('shop_id', shop.id)
      : await sb.from('shops').update(data.target === 'banner' ? { banner_url: url } : { logo_url: url, logo_variants: null }).eq('id', shop.id);
    if (result.error) throw new Error('Save failed');
    return { ok: true };
  });
