import { describe, it, expect } from 'vitest';
import catalog from '@/lib/zorgkast-pdf-catalog.json';
import { digitalCopy, localizeZorgkastProduct, ZORGKAST_ID } from '@/lib/zorgkast-products';

describe('Zorgkast localized product text', () => {
  const [name, file] = Object.entries(catalog)[0]!;
  const product = { name: `${name} (${file.language.toUpperCase()})`, description: 'Complete originele beschrijving', shop_id: ZORGKAST_ID, is_digital: true, image_url: '/original.jpg', price_cents: 2900 };
  it('uses the verified file language and page count without replacing the image or price', () => {
    expect(Object.keys(catalog)).toHaveLength(148);
    for (const language of ['en', 'ps', 'fa'] as const) {
      const localized = localizeZorgkastProduct(product, language)!;
      expect(localized.description).toBe(digitalCopy[language].summary(file.pages, file.language));
      expect(localized.image_url).toBe(product.image_url);
      expect(localized.price_cents).toBe(product.price_cents);
      expect(localized.name).toBe(product.name);
    }
  });
  it('keeps the complete description in its source language', () => {
    expect(localizeZorgkastProduct(product, 'nl')).toBe(product);
  });
  it('does not alter another shop or invent metadata for a missing PDF', () => {
    expect(localizeZorgkastProduct({ ...product, shop_id: 'other' }, 'fa')).toBeUndefined();
    expect(localizeZorgkastProduct({ ...product, name: 'Unknown PDF' }, 'fa')).toBeUndefined();
  });
  it('provides local text for physical products without AI or changes to fulfillment fields', () => {
    for (const language of ['nl', 'en', 'ps', 'fa'] as const) {
      const physical = { ...product, name: "Fashion Retro Women's Coat, Warm Printed Long Coat", is_digital: false };
      const localized = localizeZorgkastProduct(physical, language)!;
      expect(localized.description).toContain('2XL');
      expect(localized.image_url).toBe(physical.image_url);
      expect(localized.is_digital).toBe(false);
    }
  });
});
