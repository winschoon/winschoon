// Shared options for the free public gift finder (/cadeauzoeker). No AI, no costs:
// a simple keyword match over the live catalogue of all platform shops.

export const GIFT_WHO = {
  iedereen: { label: "Maakt niet uit", words: [] as string[] },
  partner: { label: "Partner / lief", words: ["liefde", "lievelings", "romantisch", "sieraad", "ketting", "armband", "valentijn", "koppel", "samen"] },
  mama: { label: "Mama / oma", words: ["mama", "moeder", "oma", "moederdag", "sieraad", "bloem", "thee", "keuken"] },
  papa: { label: "Papa / opa", words: ["papa", "vader", "opa", "vaderdag", "gereedschap", "fiets", "koffie", "bbq"] },
  kind: { label: "Kind", words: ["kind", "kids", "speelgoed", "knutsel", "puzzel", "spel", "kleur", "baby"] },
  vriend: { label: "Vriend(in)", words: ["vriend", "gezellig", "spel", "mok", "beker", "planner"] },
  collega: { label: "Collega", words: ["kantoor", "bureau", "mok", "planner", "notitie", "balpen", "thermos", "lunch"] },
} as const;

export const GIFT_INTEREST = {
  verrassing: { label: "Verras me", words: ["cadeau", "gift", "set", "mok", "lievelings"] },
  koffie: { label: "Koffie & thee", words: ["koffie", "thee", "mok", "beker", "espresso", "melkopschuimer"] },
  tuin: { label: "Tuin & planten", words: ["tuin", "plant", "bloem", "zaad", "bloempot", "gieter"] },
  sport: { label: "Sport & bewegen", words: ["sport", "fitness", "yoga", "springtouw", "bidon", "hardloop"] },
  fiets: { label: "Fietsen", words: ["fiets", "fietsbel", "fietstas", "slot", "fietslamp"] },
  lezen: { label: "Lezen & leren", words: ["boek", "e-book", "lezen", "verhaal", "leren", "cursus"] },
  plannen: { label: "Plannen & opruimen", words: ["planner", "agenda", "jaarplanner", "opruim", "organizer", "budget"] },
  huis: { label: "Huis & keuken", words: ["keuken", "opberg", "lamp", "kussen", "deken", "badkamer"] },
  kerst: { label: "Kerst & feest", words: ["kerst", "nieuwjaar", "oudjaar", "feest", "advent"] },
  ramadan: { label: "Ramadan & Eid", words: ["ramadan", "suikerfeest", "islam", "offerfeest"] },
} as const;

export const GIFT_BUDGET = {
  tot10: { label: "Tot €10", min: 0, max: 1000 },
  tot25: { label: "Tot €25", min: 0, max: 2500 },
  "25-50": { label: "€25 – €50", min: 2500, max: 5000 },
  "alles": { label: "Maakt niet uit", min: 0, max: 100000 },
} as const;

export const GIFT_KIND = {
  alles: "Alles",
  fysiek: "Pakketje thuis",
  digitaal: "Direct downloaden",
} as const;

export type GiftWho = keyof typeof GIFT_WHO;
export type GiftInterest = keyof typeof GIFT_INTEREST;
export type GiftBudget = keyof typeof GIFT_BUDGET;
export type GiftKind = keyof typeof GIFT_KIND;

export type GiftSearch = { voor: GiftWho; interesse: GiftInterest; budget: GiftBudget; soort: GiftKind };

function pick<T extends string>(value: unknown, allowed: Record<T, unknown>, fallback: T): T {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(allowed, value) ? (value as T) : fallback;
}

export function parseGiftSearch(s: Record<string, unknown>): GiftSearch {
  return {
    voor: pick(s["voor"], GIFT_WHO, "iedereen"),
    interesse: pick(s["interesse"], GIFT_INTEREST, "verrassing"),
    budget: pick(s["budget"], GIFT_BUDGET, "tot25"),
    soort: pick(s["soort"], GIFT_KIND, "alles"),
  };
}

/** Score a product: interest words count double, recipient words add on top. */
export function giftScore(text: string, search: GiftSearch): number {
  const t = text.toLowerCase();
  let score = 0;
  for (const w of GIFT_INTEREST[search.interesse].words) if (t.includes(w)) score += 2;
  for (const w of GIFT_WHO[search.voor].words) if (t.includes(w)) score += 1;
  return score;
}

export const GIFT_FAQ = [
  ["Is de cadeauzoeker gratis?", "Ja. Je hoeft niets te downloaden en geen account te maken. Kies een paar dingen en je ziet direct cadeaus die passen."],
  ["Waar komen de cadeaus vandaan?", "Uit alle winkels van het Winschoon-platform, zoals Koffiekraal, Groenhoek, Fietsfix, Sportsprong en Weekvonkje. Je bestelt rechtstreeks in die winkel."],
  ["Wat kost verzenden?", "Verzenden binnen Nederland is gratis; de kosten zitten al in de prijs. Bij elk fysiek product staat de verwachte levertijd."],
  ["Ik heb op het laatste moment een cadeau nodig.", "Kies dan 'Direct downloaden'. Digitale cadeaus, zoals planners en boekjes, krijg je meteen na betaling als PDF."],
  ["Kan ik een cadeau terugsturen?", "Ja, je hebt 14 dagen bedenktijd na ontvangst van een fysiek product. Kijk voor de details op de klantenservicepagina."],
] as const;
