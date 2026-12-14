import { Link } from "@tanstack/react-router";
import { ProductVisual } from "./ProductVisual";
import { formatPrice, SPONSORED_LABEL, isOwnShopLink, OWN_SHOP_LABEL } from "@/lib/format";
import type { PublicProduct } from "@/lib/public.functions";
import {deliveryLabel} from '@/lib/cj';
import {useLang} from '@/lib/i18n';

export function ProductCard({ product, shopSlug, color, shopName }: { product: PublicProduct; shopSlug: string; color: string; shopName?: string }) {
  const {lang}=useLang();
  return (
    <Link to="/s/$slug/p/$product" params={{ slug: shopSlug, product: product.slug }} className="group block">
      <ProductVisual name={product.name} imageUrl={product.image_url} color={color} digital={product.is_digital} />
      <div className="mt-2 space-y-0.5">
        {shopName && <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{shopName}</p>}
        <p className="line-clamp-2 font-medium group-hover:underline">{product.name}</p>
        <p className="text-sm text-muted-foreground">{formatPrice(product.price_cents)}</p>
        {!product.is_digital&&product.cj_origin&&<p className="text-xs text-muted-foreground">{deliveryLabel(product.cj_origin,lang,product.delivery_days)}</p>}
        {product.is_affiliate && <span className="inline-block rounded bg-sponsored px-1.5 py-0.5 text-[11px] font-medium text-sponsored-foreground">{isOwnShopLink(product.affiliate_url) ? OWN_SHOP_LABEL : SPONSORED_LABEL}</span>}
      </div>
    </Link>
  );
}
