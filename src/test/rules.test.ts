import { describe, expect, it } from "vitest";
import { csvToProducts, priceToCents } from "@/lib/csv";
import { cleanSearch, slugify, SPONSORED_LABEL, SPONSORED_REL } from "@/lib/format";

describe("CSV product import", () => {
  it("reads Dutch headers, semicolons and comma prices", () => {
    const rows = csvToProducts('naam;prijs;categorie\n"Planner; A4";12,95;Printables\nMok;1.234,50;Keuken');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ name: "Planner; A4", price_cents: 1295, category: "Printables" });
    expect(rows[1]?.price_cents).toBe(123450);
  });
  it("skips rows without a name and returns nothing without a name column", () => {
    expect(csvToProducts("name,price\n,5\nCap,5")).toHaveLength(1);
    expect(csvToProducts("price\n5")).toHaveLength(0);
  });
  it("parses euro prices", () => {
    expect(priceToCents("€ 9.99")).toBe(999);
  });
});

describe("Affiliate label", () => {
  it("uses the exact required label and rel", () => {
    expect(SPONSORED_LABEL).toBe("Advertentie - via partnerlink");
    expect(SPONSORED_REL).toBe("sponsored noopener");
  });
});

describe("Clean URLs and search", () => {
  it("makes clean slugs", () => {
    expect(slugify("Ramadan & Eid")).toBe("ramadan-en-eid");
    expect(slugify("Café Één!")).toBe("cafe-een");
  });
  it("strips filter-breaking characters", () => {
    expect(cleanSearch("planner,(x)%")).toBe("planner x");
  });
});
