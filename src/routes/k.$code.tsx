import { pageMeta } from "@/lib/metadata";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { resolveShortLink } from "@/lib/public.functions";

export const Route = createFileRoute("/k/$code")({
  loader: async ({ params }) => {
    const r = await resolveShortLink({ data: { code: params.code } });
    if (r) throw redirect({ to: "/s/$slug/p/$product", params: { slug: r.shopSlug, product: r.productSlug }, statusCode: 302 });
    return null;
  },
  head: () => pageMeta("Korte productlink - WINSCHOON","Open een product via een korte Winschoon-link."),
  component: () => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Deze link bestaat niet (meer).</h1>
      <Link to="/" className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground">WINSCHOON</Link>
    </div>
  ),
});
