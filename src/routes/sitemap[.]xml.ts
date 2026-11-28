import { createFileRoute } from "@tanstack/react-router";
import { publicClient } from "@/lib/public.server";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const { data } = await publicClient().from("shops").select("slug").limit(5000);
        const urls = ["/", "/hulp", "/hulp/sjablonen", "/zoeken"].map((p) => `<url><loc>${origin}${p}</loc></url>`);
        const maps = (data ?? []).map((s) => `<sitemap><loc>${esc(`${origin}/s/${s.slug}/sitemap.xml`)}</loc></sitemap>`);
        // Platform pages plus an index pointing at every shop's own sitemap.
        const body = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${maps.join("")}</sitemapindex>`;
        const pages = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
        const wantPages = new URL(request.url).searchParams.has("pages");
        return new Response(wantPages ? pages : body.replace("<sitemapindex xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">", `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${origin}/sitemap.xml?pages=1</loc></sitemap>`), {
          headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
        });
      },
    },
  },
});
