import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin;
        return new Response(`User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /beheer/\nDisallow: /admin\nDisallow: /nieuw\nSitemap: ${origin}/sitemap.xml\n`, {
          headers: { "content-type": "text/plain" },
        });
      },
    },
  },
});
