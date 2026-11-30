import { describe, expect, it } from 'vitest';
import { matchesShopCategory, shopMenu } from '../lib/shop-menu';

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