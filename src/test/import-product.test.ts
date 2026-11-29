import { describe, expect, it } from "vitest";
import { importProductArguments, importProductSchema } from "@/lib/import-product";

const product = {
  shop_slug: "kastkompas", name: "Opbergmand", description: "Opbergmand met handgrepen",
  price_cents: 1995, image_url: "https://example.com/basket.jpg", category: "Opbergen",
  delivery_days: 11, cj_product_id: "product-123", cj_variant_id: "variant-123",
  cj_cost_cents: 500, cj_shipping_cents: 300, seo_title: "Opbergmand",
  seo_description: "Opbergmand met handgrepen", image_alt: "Opbergmand",
};
describe("External product import rules", () => {
  it("requests the fixed limit of 20 imports per shop per day", () => {
    expect(importProductArguments("a".repeat(64), product)._daily_limit).toBe(20);
  });
  it("requires the exact CJ variant for shop-scoped upserts", () => {
    expect(importProductSchema.safeParse({ ...product, cj_variant_id: "" }).success).toBe(false);
    expect(importProductSchema.safeParse(product).success).toBe(true);
  });
});