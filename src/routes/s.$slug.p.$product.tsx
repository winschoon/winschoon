import { shopHead } from "@/lib/shop-identity";
import { trackShop } from "@/components/shop/ShopTracker";
import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, FileDown } from "lucide-react";
import { ProductVisual } from "@/components/shop/ProductVisual";
import { shopQuery } from "@/lib/queries";
import { relatedQuery } from "@/lib/library-queries";
import { RelatedProducts } from "@/components/shop/RelatedProducts";
import { placeOrder } from "@/lib/public.functions";
import { formatPrice, SPONSORED_LABEL, SPONSORED_REL } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/s/$slug/p/$product")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(shopQuery(params.slug));
    const product = data.products.find((p) => p.slug === params.product);
    if (!product) throw notFound();
    await context.queryClient.ensureQueryData(relatedQuery(data.shop.id, product.category));
    return { product, shopName: data.shop.name, shop: data.shop };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product - WINSCHOON" }, { name: "robots", content: "noindex" }] };
    const p = loaderData.product;
    const desc = p.description ?? p.name;
    const img = p.image_url && /^https:\/\//.test(p.image_url) ? p.image_url : null;
    const identity=shopHead(loaderData.shop,p.name,`/p/${p.slug}`,desc);
    return {
      ...identity,
      meta: [
        ...identity.meta,
        { name: "description", content: desc },
        { property: "og:title", content: p.name },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: img ? "summary_large_image" : "summary" },
        ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
      ],
    };
  },
  notFoundComponent: () => <p className="p-10 text-center">Product niet gevonden.</p>,
  errorComponent: () => <p className="p-10 text-center">Er ging iets mis.</p>,
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { product } = Route.useLoaderData();
  const { data } = useSuspenseQuery(shopQuery(slug));
  const { shop } = data;
  const { t, lang } = useLang();
  const order = useServerFn(placeOrder);
  const [done, setDone] = useState(false);
  const [qty, setQty] = useState(1);
  const [cartAdded,setCartAdded]=useState(false);
  const mut = useMutation({
    mutationFn: order,
    onSuccess: (r) => { if (r.ok) setDone(true); },
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10"><div className="grid gap-8 md:grid-cols-2">
      <ProductVisual name={product.name} imageUrl={product.image_url} color={shop.primary_color} digital={product.is_digital} priority />
      <div>
        <Link to="/s/$slug" params={{ slug }} className="text-sm text-muted-foreground hover:underline">← {t.backToShop}</Link>
        {product.category && <p className="mt-4 text-sm font-semibold uppercase tracking-wide" style={{ color: shop.primary_color }}>{product.category}</p>}
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{product.name}</h1>
        <p className="mt-3 text-2xl font-semibold">{formatPrice(product.price_cents)}</p>
        {product.is_digital && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm"><FileDown className="h-4 w-4" aria-hidden="true" />{t.digital}</p>
        )}
        {product.description && <p className="mt-5 leading-relaxed text-muted-foreground">{product.description}</p>}

        {product.is_affiliate && product.affiliate_url ? (
          <div className="mt-8 space-y-2">
            <span className="inline-block rounded bg-sponsored px-2 py-1 text-xs font-semibold text-sponsored-foreground">{SPONSORED_LABEL}</span>
            <a href={product.affiliate_url} target="_blank" rel={`${SPONSORED_REL} nofollow`} className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] px-5 py-3 font-semibold text-primary-foreground" style={{ backgroundColor: shop.primary_color }}>
              {t.viewAtPartner} <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : done ? (
          <p className="mt-8 rounded-[var(--radius)] bg-accent p-4 text-accent-foreground" role="status">{t.orderPlaced}</p>
        ) : (
          <form
            className="mt-8 space-y-3 rounded-[var(--radius)] border border-border bg-card p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              mut.mutate({ data: { shopId: shop.id, productId: product.id, qty, name: String(f.get("name") ?? ""), email: String(f.get("email") ?? ""), address: String(f.get("address") ?? "") } });
            }}
          >
            <Button type="button" variant="outline" onClick={() => {setCartAdded(true);trackShop(shop.id,'cart',window.location.pathname);}}>{cartAdded ? (lang === 'nl' ? 'Toegevoegd ✓' : lang === 'en' ? 'Added ✓' : 'اضافه شو ✓') : (lang === 'nl' ? 'In winkelwagen' : lang === 'en' ? 'Add to cart' : 'ټوکرۍ ته اضافه کړئ')}</Button>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="o-name">{t.name}</Label><Input id="o-name" name="name" required maxLength={120} /></div>
              <div><Label htmlFor="o-email">{t.email}</Label><Input id="o-email" name="email" type="email" required /></div>
            </div>
            {!product.is_digital && <div><Label htmlFor="o-address">{t.address}</Label><Textarea id="o-address" name="address" rows={2} required /></div>}
            <div className="flex items-end gap-3">
              <div className="w-24"><Label htmlFor="o-qty">{t.quantity}</Label><Input id="o-qty" type="number" min={1} max={99} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} /></div>
              <Button type="submit" disabled={mut.isPending} className="flex-1 rounded-[var(--radius)] px-5 py-2.5 font-semibold text-primary-foreground disabled:opacity-60" style={{ backgroundColor: shop.primary_color }}>
                {t.order} · {formatPrice(product.price_cents * qty)}
              </Button>
            </div>
            {(mut.isError || mut.data?.ok === false) && <p className="text-sm text-destructive">Bestellen mislukt. Probeer het opnieuw.</p>}
          </form>
        )}
      </div></div>
      <RelatedProducts shopId={shop.id} category={product.category} />
    </main>
  );
}
