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