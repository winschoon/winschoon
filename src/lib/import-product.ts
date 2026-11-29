import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const imageUrl = z.string().max(2048).url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "Image URL must use HTTPS without credentials");
const cents = z.number().int().min(0).max(100_000_000);

export const importProductSchema = z.object({
  shop_slug: text(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: text(200),
  description: text(20_000),
  price_cents: cents.refine((value) => value > 0),
  image_url: imageUrl,
  extra_image_urls: z.array(imageUrl).max(20).optional(),
  category: text(200),
  delivery_days: z.number().int().min(1).max(365),
  cj_product_id: text(200),
  cj_variant_id: text(200),
  cj_cost_cents: cents,
  cj_shipping_cents: cents,
  google_product_category: text(200).optional(),
  seo_title: text(200),
  seo_description: text(1000),
  image_alt: text(500),
}).strict();

export function importProductArguments(tokenHash: string, product: z.infer<typeof importProductSchema>) {
  return { _token_hash: tokenHash, _product: product, _daily_limit: 20 };
}