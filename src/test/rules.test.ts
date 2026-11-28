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

import { shopBase, shopTitle, liveStatus, isAmsterdamSummaryTime } from '@/lib/shop-identity';
describe('Separate shop identity',()=>{
 it('uses only its own verified domain',()=>{expect(shopBase({slug:'weekvonkje',verified_domain:'weekvonkje.winschoon.com'})).toBe('https://weekvonkje.winschoon.com/s/weekvonkje');expect(shopTitle({name:'Kastkompas',title_template:'{page} | {shop}'},'Producten')).toBe('Producten | Kastkompas');});
});
describe('Live shop colours',()=>{
 it('green when visitors are present',()=>expect(liveStatus({visitors_now:2,visitors_today:3,broken_pages:[]})).toBe('active'));
 it('grey when nobody visited today',()=>expect(liveStatus({visitors_now:0,visitors_today:0,broken_pages:[]})).toBe('quiet'));
 it('red when a broken page was reported',()=>expect(liveStatus({visitors_now:2,visitors_today:3,broken_pages:['/broken']})).toBe('broken'));
});
describe('Amsterdam 08:00 summary',()=>{
 it('respects winter time',()=>expect(isAmsterdamSummaryTime(new Date('2026-11-28T07:00:00Z'))).toBe(true));
 it('respects summer time',()=>expect(isAmsterdamSummaryTime(new Date('2026-07-28T06:00:00Z'))).toBe(true));
 it('does not send at 09:00',()=>expect(isAmsterdamSummaryTime(new Date('2026-11-28T08:00:00Z'))).toBe(false));
});
import { applyDiscount, cleanCode, isGaId, trackedUrl } from '@/lib/growth';
describe('Growth tools',()=>{
 it('applies percentage discount, rounding in the customer’s favour',()=>{expect(applyDiscount(1999,10)).toBe(1800);expect(applyDiscount(1000,null)).toBe(1000);});
 it('normalises discount codes',()=>expect(cleanCode(' zomer-10! ')).toBe('ZOMER-10'));
 it('only accepts GA4 measurement IDs',()=>{expect(isGaId('G-ABC123XYZ')).toBe(true);expect(isGaId('<script>')).toBe(false);});
 it('tags product links with the post code for attribution',()=>expect(trackedUrl('https://x.nl/s/a','mok','ab12')).toBe('https://x.nl/s/a/p/mok?post=ab12'));
});
