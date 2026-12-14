import { ZorgkastProductReading } from '@/components/shop/ZorgkastProductReading';
import { digitalCopy, zorgkastPdf } from '@/lib/zorgkast-products';
import { shopHead } from "@/lib/shop-identity";
import { productSchema } from "@/lib/product-schema";
import { useEffect, useRef, useState } from "react";
import { OrderCheckout, PaymentTestModeBanner } from "@/components/shop/OrderCheckout";
import { getOrderDownloads } from "@/lib/payments.functions";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, FileDown, Truck, ShieldCheck, Download, MessageCircle } from "lucide-react";
import { ProductVisual } from "@/components/shop/ProductVisual";
import { shopShellQuery, shopProductQuery } from "@/lib/queries";
import { relatedQuery } from "@/lib/library-queries";
import { RelatedProducts } from "@/components/shop/RelatedProducts";
import { ProductReviews, ReferralShare, usePublicApps } from "@/components/shop/ShopGrowth";
import { checkDiscount } from "@/lib/growth.functions";
import { placeOrder } from "@/lib/public.functions";
import { formatPrice, SPONSORED_LABEL, SPONSORED_REL, isOwnShopLink, OWN_SHOP_LABEL } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deliveryDescription, deliveryLabel } from "@/lib/cj";
import { useOnline } from '@/components/site/AppInstall';
import { useProductTranslations } from '@/lib/use-product-translations';

export const Route = createFileRoute("/s/$slug/p/$product")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(shopShellQuery(params.slug));
    // Only this product is loaded, not the whole shop list (keeps the page light).
    const product = await context.queryClient.ensureQueryData(shopProductQuery(data.shop.id, params.product));
    await context.queryClient.ensureQueryData(relatedQuery(data.shop.id, product.category));
    return { product, shopName: data.shop.name, shop: data.shop };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product - WINSCHOON" }, { name: "robots", content: "noindex" }] };
    const p = loaderData.product;
    const desc = p.seo_description || p.description || p.name;
    const img = p.image_url && /^https:\/\//.test(p.image_url) ? p.image_url : null;
    const identity=shopHead(loaderData.shop,p.seo_title || p.name,`/p/${p.slug}`,desc);
    return {
      ...identity,
      scripts: [...identity.scripts, { type: "application/ld+json", children: JSON.stringify(productSchema(loaderData.shop,p)) }],
      meta: [
        ...identity.meta,
        { name: "description", content: desc },
        { property: "og:title", content: p.seo_title || p.name },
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
  const { product: sourceProduct } = Route.useLoaderData();
  const displayProduct = sourceProduct.cj_origin && !sourceProduct.is_digital ? { ...sourceProduct, description: deliveryDescription(sourceProduct.description, sourceProduct.delivery_days) } : sourceProduct;
  const translate = useProductTranslations([displayProduct]);
  const product = translate(displayProduct);
  const { data } = useSuspenseQuery(shopShellQuery(slug));
  const { shop } = data;
  const online = useOnline();
  const { t, lang } = useLang();
  const order = useServerFn(placeOrder);
  const [done, setDone] = useState(false);
  const [payOrder, setPayOrder] = useState<string | null>(null);
  const dl = useMutation({ mutationFn: useServerFn(getOrderDownloads) });
  useEffect(() => { const sid = new URLSearchParams(window.location.search).get('session_id'); if (sid) { setDone(true); dl.mutate({ data: { sessionId: sid } }, { onSuccess: (r) => { if (!r.downloads.length) setTimeout(() => dl.mutate({ data: { sessionId: sid } }), 5000); } }); } }, []);
  const [qty, setQty] = useState(1);
  const customerNameRef = useRef<HTMLInputElement>(null);
  const apps = usePublicApps(shop.id);
  const [code, setCode] = useState(""); const [percent, setPercent] = useState<number | null>(null);
  const check = useServerFn(checkDiscount);
  const codeMut = useMutation({ mutationFn: check, onSuccess: (r) => setPercent(r.percent) });
  const subtotal = product.price_cents * qty; const total = percent ? subtotal - Math.floor(subtotal * percent / 100) : subtotal;
  const mut = useMutation({
    mutationFn: order,
    onSuccess: (r) => { if (r.ok) setPayOrder(r.id); },
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10"><div className="grid gap-8 md:grid-cols-2">
      <ProductVisual name={product.name} alt={product.image_alt || product.name} imageUrl={product.image_url} color={shop.primary_color} digital={product.is_digital} priority />
      <div>
        <Link to="/s/$slug" params={{ slug }} className="text-sm text-muted-foreground hover:underline">← {t.backToShop}</Link>
        {product.category && <p className="mt-4 text-sm font-semibold uppercase tracking-wide" style={{ color: shop.primary_color }}>{product.category}</p>}
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{product.name}</h1>
        <p className="mt-3 text-2xl font-semibold">{formatPrice(product.price_cents)}</p>
        {!product.is_affiliate && <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-label={lang==='nl'?'Voordelen':'Benefits'}>
          {product.is_digital
            ? <li className="inline-flex items-center gap-1.5"><Download className="h-4 w-4" aria-hidden="true" />{lang==='nl'?'Direct downloaden na betaling':'Instant download after payment'}</li>
            : <li className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4" aria-hidden="true" />{lang==='nl'?'Gratis verzending':'Free shipping'}</li>}
          <li className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{lang==='nl'?'Veilig betalen via Stripe':'Secure payment via Stripe'}</li>
        </ul>}
        {slug !== 'zorgkast' && slug !== 'pootzijde' && <a href={`https://wa.me/31687261150?text=${encodeURIComponent(`${lang==='nl'?'Hallo Winschoon, ik heb een vraag over':'Hello Winschoon, I have a question about'}: ${product.name} (${shop.name}) https://webshop.winschoon.com/s/${slug}/p/${product.slug}`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#25D366] px-4 py-1.5 text-sm font-medium text-[#128C7E] hover:bg-[#25D366]/10"><MessageCircle className="h-4 w-4" aria-hidden="true" />{lang==='nl'?'Vraag of bestel via WhatsApp':'Ask or order via WhatsApp'}</a>}
        {!product.is_digital && product.cj_origin && <p className="mt-2 text-sm text-muted-foreground">{deliveryLabel(product.cj_origin,lang,product.delivery_days)}</p>}
        {product.is_digital && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm"><FileDown className="h-4 w-4" aria-hidden="true" />{t.digital}</p>
        )}
        {slug==='zorgkast'&&product.is_digital&&<ZorgkastProductReading name={sourceProduct.name} slug={sourceProduct.slug}/>}
        {product.description && (() => {
          const lines = product.description.split('\n');
          const at = lines.findIndex((l) => /^levering en verzending\b/i.test(l.trim()));
          if (at < 0) return <p className="mt-5 whitespace-pre-line leading-relaxed text-muted-foreground">{product.description}</p>;
          return <div className="mt-5 whitespace-pre-line leading-relaxed text-muted-foreground">{lines.slice(0, at).join('\n')}{<span className="mt-4 block text-sm font-semibold text-foreground">{lines[at]}</span>}{lines.slice(at + 1).join('\n')}</div>;
        })()}

        {slug==='zorgkast'&&sourceProduct.description&&sourceProduct.description!==product.description&&<details className="mt-5 rounded-lg border p-4"><summary className="cursor-pointer font-semibold">{digitalCopy[lang].original}</summary><p className="mt-3 whitespace-pre-wrap" dir="ltr" lang={zorgkastPdf(sourceProduct.name)?.language}>{sourceProduct.description}</p></details>}
        {slug==='zorgkast'&&product.is_digital&&<p className="mt-3 text-sm text-muted-foreground">{digitalCopy[lang].notice}</p>}
        {product.is_affiliate && product.affiliate_url ? (
          <div className="mt-8 space-y-2">
            {!isOwnShopLink(product.affiliate_url) && <span className="inline-block rounded bg-sponsored px-2 py-1 text-xs font-semibold text-sponsored-foreground">{SPONSORED_LABEL}</span>}
            <a href={product.affiliate_url} target="_blank" rel={isOwnShopLink(product.affiliate_url) ? 'noopener' : `${SPONSORED_REL} nofollow`} className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] px-5 py-3 font-semibold text-primary-foreground" style={{ backgroundColor: shop.primary_color }}>
              {isOwnShopLink(product.affiliate_url) ? (lang === 'nl' ? OWN_SHOP_LABEL : 'Order at winschoon.com') : t.viewAtPartner} <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        ) : done ? (
          <div className="mt-8"><p className="rounded-[var(--radius)] bg-accent p-4 text-accent-foreground" role="status">{lang === 'nl' ? 'Bedankt voor je betaling! ' : lang === 'en' ? 'Thank you for your payment! ' : lang === 'fa' ? 'از پرداخت شما سپاسگزاریم! ' : 'ستاسو د تادیې مننه! '}{t.orderPlaced}</p>{dl.data?.downloads.map((d) => <a key={d.url} href={d.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-[var(--radius)] bg-primary px-4 py-2 text-primary-foreground"><FileDown className="h-4 w-4" />Download je PDF{dl.data.downloads.length > 1 ? `: ${d.name}` : ''}</a>)}{apps['referral'] && mut.data?.ok && mut.data.referral && <ReferralShare slug={slug} code={mut.data.referral} />}</div>
        ) : payOrder ? (
          <div className="mt-8 space-y-3"><PaymentTestModeBanner /><OrderCheckout orderId={payOrder} returnUrl={`${window.location.origin}${window.location.pathname}?session_id={CHECKOUT_SESSION_ID}`} /><Button type="button" variant="outline" onClick={() => setPayOrder(null)}>{lang === 'nl' ? 'Annuleren' : lang === 'en' ? 'Cancel' : lang === 'fa' ? 'لغو' : 'لغوه'}</Button></div>
        ) : (
          <form
            className="mt-8 space-y-3 rounded-[var(--radius)] border border-border bg-card p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!online) return;
              const f = new FormData(e.currentTarget);
              const ref = sessionStorage.getItem(`winschoon-ref-${shop.id}`) ?? undefined; const post = sessionStorage.getItem(`winschoon-post-${shop.id}`) ?? undefined;
              mut.mutate({ data: { shopId: shop.id, productId: product.id, qty, ...(percent ? { discountCode: code } : {}), ...(ref ? { ref } : {}), ...(post ? { post } : {}), name: String(f.get("name") ?? ""), email: String(f.get("email") ?? ""), address: String(f.get("address") ?? "") } });
            }}
          >
            <Button type="button" variant="outline" onClick={() => { customerNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); customerNameRef.current?.focus({ preventScroll: true }); }}>{lang === 'nl' ? 'Bestel dit product' : lang === 'en' ? 'Order this product' : lang === 'fa' ? 'سفارش این محصول' : 'دا محصول فرمایش کړئ'}</Button>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><Label htmlFor="o-name">{t.name}</Label><Input ref={customerNameRef} id="o-name" name="name" autoComplete="name" required maxLength={120} className="min-h-11 text-base" /></div>
              <div><Label htmlFor="o-email">{t.email}</Label><Input id="o-email" name="email" type="email" inputMode="email" autoComplete="email" required className="min-h-11 text-base" /></div>
            </div>
            {!product.is_digital && <div><Label htmlFor="o-address">{t.address}</Label><Textarea id="o-address" name="address" autoComplete="street-address" rows={2} required className="text-base" /></div>}
            {apps['discounts'] && <div><Label htmlFor="o-code">Kortingscode</Label><div className="flex gap-2"><Input id="o-code" value={code} onChange={(e) => { setCode(e.target.value); setPercent(null); }} maxLength={32} /><Button type="button" variant="outline" disabled={!code.trim() || codeMut.isPending} onClick={() => codeMut.mutate({ data: { shopId: shop.id, code } })}>Toepassen</Button></div>{codeMut.isSuccess && <p role="status" className={`mt-1 text-sm ${percent ? 'text-primary' : 'text-destructive'}`}>{percent ? `${percent}% korting toegepast` : 'Deze code is niet geldig'}</p>}</div>}
            <div className="flex items-end gap-3">
              <div className="w-24"><Label htmlFor="o-qty">{t.quantity}</Label><Input id="o-qty" type="number" min={1} max={99} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} /></div>
              <Button type="submit" disabled={mut.isPending || !online} className="min-h-11 flex-1 rounded-[var(--radius)] px-5 py-2.5 font-semibold text-primary-foreground disabled:opacity-60" style={{ backgroundColor: shop.primary_color }}>
                {t.order} · {percent && <s className="me-1 opacity-70">{formatPrice(subtotal)}</s>}{formatPrice(total)}
              </Button>
            </div>
            {(mut.isError || mut.data?.ok === false) && <p className="text-sm text-destructive">Bestellen mislukt. Probeer het opnieuw.</p>}
          </form>
        )}
      </div></div>
      <ProductReviews shopId={shop.id} productId={product.id} />
      <RelatedProducts shopId={shop.id} category={product.category} />
    </main>
  );
}
