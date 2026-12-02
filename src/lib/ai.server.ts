import { generateImage } from "@lovable.dev/ai-gateway";
import { generateResponse } from './gemini.server';

export type GeneratedShop = {
  slogan: string;
  about: string;
  menu: string[];
  logo_svg: string;
  products: { name: string; description: string; price_cents: number; category: string }[];
};

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["slogan", "about", "menu", "logo_svg", "products"],
  properties: {
    slogan: { type: "string" },
    about: { type: "string" },
    menu: { type: "array", items: { type: "string" } },
    logo_svg: { type: "string" },
    products: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "description", "price_cents", "category"],
        properties: {
          name: { type: "string" },
          description: { type: "string" },
          price_cents: { type: "integer" },
          category: { type: "string" },
        },
      },
    },
  },
} as const;

const LANG_NAME: Record<string, string> = { nl: "Dutch", en: "English", ps: "Pashto", fa: "Dari (Afghan Persian)" };

export async function generateShopContent(input: {
  name: string;
  niche: string;
  language: string;
  primary: string;
  accent: string;
}): Promise<GeneratedShop> {
  const lang = LANG_NAME[input.language] ?? "Dutch";
  const res = await generateResponse({
    model: "google/gemini-3.1-flash-lite",
    instructions:
      "You create starter content for small webshops on a free platform. Be concrete, friendly and realistic. Never invent trademarks or brand names of other companies.",
    input: [
      {
        role: "user",
        content: `Shop name: ${input.name}\nNiche: ${input.niche}\nWrite everything in ${lang}.\nReturn: a short slogan (max 8 words); an 'about' text of 2-3 sentences; a menu of 3-6 product categories; exactly 10 products that fit the niche, each with name, 1-2 sentence description, a realistic price in euro cents, and a category from the menu; and logo_svg: a simple, clean, self-contained SVG logo (viewBox="0 0 200 200", no scripts, no external references, no <image>, no fonts other than sans-serif) using the colours ${input.primary} and ${input.accent}, with a simple symbol and the initials of the shop.`,
      },
    ],
    text: { format: { type: "json_schema", name: "shop", schema, strict: true } },
  });
  const text = res.output
    .flatMap((o) => (o.type === "message" ? o.content : []))
    .map((c) => (c.type === "output_text" ? c.text : ""))
    .join("");
  const parsed = JSON.parse(text) as GeneratedShop;
  parsed.logo_svg = sanitizeSvg(parsed.logo_svg);
  parsed.products = parsed.products.slice(0, 10);
  return parsed;
}

/** Keeps only an <svg> document without scripts, handlers or external refs. Rendered via <img> only. */
export function sanitizeSvg(svg: string): string {
  const m = svg.match(/<svg[\s\S]*<\/svg>/i);
  if (!m) return "";
  return m[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|xlink:href)\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "")
    .slice(0, 20000);
}

export async function generateImageJpeg(prompt: string): Promise<Uint8Array> {
  const res = await generateImage({
    model: "openai/gpt-image-2.5-sunburst",
    prompt,
    size: "1024x1024",
    quality: "medium",
    output_format: "jpeg",
    output_compression: 80,
  });
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image returned");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
