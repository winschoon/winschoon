import { describe, expect, it } from 'vitest';
import { matchesShopCategory, productsForShop, shopMenu } from '../lib/shop-menu';

describe('optional shop submenus', () => {
  const menu = ['E-books', 'Printables > Puzzels', 'Printables > Kleurplaten'];
  it('keeps plain entries and groups subcategories', () => {
    expect(shopMenu(menu)).toEqual([{ name: 'E-books', subs: [] }, { name: 'Printables', subs: ['Puzzels', 'Kleurplaten'] }]);
  });
  it('includes the main category and its subs for the main filter', () => {
    expect(['Printables', 'Puzzels', 'Kleurplaten', 'E-books'].filter(category => matchesShopCategory(menu, 'Printables', category))).toEqual(['Printables', 'Puzzels', 'Kleurplaten']);
  });
  it('filters a subcategory exactly', () => {
    expect(['Printables', 'Puzzels', 'Kleurplaten'].filter(category => matchesShopCategory(menu, 'Puzzels', category))).toEqual(['Puzzels']);
  });
  it('keeps plain category filtering unchanged', () => {
    expect(matchesShopCategory(menu, 'E-books', 'E-books')).toBe(true);
    expect(matchesShopCategory(menu, 'E-books', 'Puzzels')).toBe(false);
  });
});
describe('shop product isolation', () => {
  it('keeps only products belonging to the loaded shop', () => {
    const products = [
      { id: 'toy', shop_id: 'kleinkunst' },
      { id: 'planner', shop_id: 'weekvonkje' },
      { id: 'pet', shop_id: 'pootzijde' },
    ];
    expect(productsForShop(products, 'weekvonkje')).toEqual([{ id: 'planner', shop_id: 'weekvonkje' }]);
  });
});

import { visibleShopMenu } from '../lib/shop-menu';
describe('automatic storefront menu', () => {
  it('hides empty items, flattens single subs and appends busy unlisted categories', () => {
    const menu = ['Leeg', 'Printables > Puzzels', 'Printables > Kleurplaten', 'Boeken'];
    const cats = ['Puzzels', 'Boeken', 'Mokken', 'Mokken', 'Mokken', 'Los', null];
    expect(visibleShopMenu(menu, cats)).toEqual([{ name: 'Printables', subs: [] }, { name: 'Boeken', subs: [] }, { name: 'Mokken', subs: [] }]);
  });
  it('keeps a dropdown when two subs have products', () => {
    expect(visibleShopMenu(['A > X', 'A > Y'], ['X', 'Y'])).toEqual([{ name: 'A', subs: ['X', 'Y'] }]);
  });
});
