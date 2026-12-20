export type ShopMenuItem = { name: string; subs: string[] };

export function shopMenu(entries: string[]): ShopMenuItem[] {
  const items: ShopMenuItem[] = [];
  for (const entry of entries) {
    const separator = entry.indexOf('>');
    const main = separator < 0 ? entry : entry.slice(0, separator).trim();
    const sub = separator < 0 ? '' : entry.slice(separator + 1).trim();
    const name = main && sub ? main : entry;
    let item = items.find(item => item.name === name);
    if (!item) {
      item = { name, subs: [] };
      items.push(item);
    }
    if (main && sub && !item.subs.includes(sub)) item.subs.push(sub);
  }
  return items;
}

export function matchesShopCategory(entries: string[], selected: string, category: string | null): boolean {
  if (category === selected) return true;
  return shopMenu(entries).find(item => item.name === selected)?.subs.includes(category ?? '') ?? false;
}

/** Never render another shop's catalogue, even if a cached response is stale or malformed. */
export function productsForShop<T extends { shop_id: string }>(products: T[], shopId: string): T[] {
  return products.filter(product => product.shop_id === shopId);
}

/** Storefront menu: hides empty items, flattens single-sub mains and appends unlisted categories with 3+ products. */
export function visibleShopMenu(entries: string[], categories: (string | null)[]): ShopMenuItem[] {
  const counts = new Map<string, number>();
  for (const c of categories) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  const has = (c: string) => (counts.get(c) ?? 0) > 0;
  const out: ShopMenuItem[] = [];
  const listed = new Set<string>();
  for (const item of shopMenu(entries)) {
    listed.add(item.name); item.subs.forEach(s => listed.add(s));
    const subs = item.subs.filter(has);
    if (subs.length === 0 && !has(item.name)) continue;
    out.push({ name: item.name, subs: subs.length === 1 && !has(item.name) ? [] : subs });
  }
  for (const [c, n] of counts) if (n >= 3 && !listed.has(c)) out.push({ name: c, subs: [] });
  return out;
}
