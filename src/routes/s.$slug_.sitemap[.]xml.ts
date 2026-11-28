import { createFileRoute } from "@tanstack/react-router";
import { publicClient } from "@/lib/public.server";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export const Route = createFileRoute("/s/$slug_/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const origin = new URL(request.url).origin;
        const sb = publicClient();
        const { data: shop } = await sb.from("shops").select("id, slug").eq("slug", params.slug).maybeSingle();
        if (!shop) return new Response("Not found", { status: 404 });
        const [{ data: products }, { data: pages }] = await Promise.all([
          sb.from("products").select("slug").eq("shop_id", shop.id).limit(5000),
          sb.from("pages").select("slug").eq("shop_id", shop.id),
        ]);
        const base = `${origin}/s/${shop.slug}`;
        const locs = [base, ...(products ?? []).map((p) => `${base}/p/${p.slug}`), ...(pages ?? []).map((p) => `${base}/pagina/${p.slug}`)];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((l) => `<url><loc>${esc(l)}</loc></url>`).join("")}</urlset>`;
        return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
      },
    },
  },
});
