export type CsvProduct = {
  name: string;
  description: string;
  price_cents: number;
  category: string;
  image_url: string;
};

/** Parses CSV text (comma or semicolon separated, quoted fields allowed). */
export function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

/** Price text like "12,95", "€ 12.95" or "1.234,50" to cents. */
export function priceToCents(raw: string): number {
  let s = raw.replace(/[^\d.,]/g, "");
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(",", ".");
  const n = Number.parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

/** Maps CSV rows (with header: name/naam, description/beschrijving, price/prijs, category/categorie, image/afbeelding) to products. */
export function csvToProducts(text: string): CsvProduct[] {
  const rows = parseCsv(text);
  const header = rows[0];
  if (!header) return [];
  const h = header.map((x) => x.trim().toLowerCase());
  const idx = (...names: string[]) => h.findIndex((x) => names.includes(x));
  const iName = idx("name", "naam", "title", "titel");
  const iDesc = idx("description", "beschrijving", "omschrijving");
  const iPrice = idx("price", "prijs");
  const iCat = idx("category", "categorie");
  const iImg = idx("image", "image_url", "afbeelding", "foto");
  if (iName < 0) return [];
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  return rows
    .slice(1)
    .map((r) => ({
      name: get(r, iName).slice(0, 200),
      description: get(r, iDesc).slice(0, 2000),
      price_cents: priceToCents(get(r, iPrice)),
      category: get(r, iCat).slice(0, 60),
      image_url: /^https:\/\//.test(get(r, iImg)) ? get(r, iImg) : "",
    }))
    .filter((p) => p.name.length > 0)
    .slice(0, 500);
}
