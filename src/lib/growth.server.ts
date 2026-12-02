import { generateResponse } from './gemini.server';
const LANG: Record<string,string> = { nl: 'Dutch', en: 'English', ps: 'Pashto', fa: 'Dari (Afghan Persian)' };
function textOf(res: { output: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> }) { return res.output.flatMap(o => o.type === 'message' ? (o.content ?? []) : []).map(c => c.type === 'output_text' ? c.text ?? '' : '').join(''); }
export async function writeCaption(input: { shop: string; niche: string | null; language: string; product: string; description: string | null; price: string }) {
  const res = await generateResponse({ model: 'google/gemini-3.1-flash-lite', instructions: 'You write short, warm, honest social media captions for small webshops. No false claims, no fake scarcity, no emojis spam (max 3).', input: [{ role: 'user', content: `Write in ${LANG[input.language] ?? 'Dutch'}. Shop: ${input.shop} (${input.niche ?? ''}). Product: ${input.product}. ${input.description ?? ''} Price ${input.price}. Return a caption of max 60 words with a call to action, and 5-8 relevant hashtags.` }], text: { format: { type: 'json_schema', name: 'caption', strict: true, schema: { type: 'object', additionalProperties: false, required: ['caption','hashtags'], properties: { caption: { type: 'string' }, hashtags: { type: 'array', items: { type: 'string' } } } } } } });
  const r = JSON.parse(textOf(res)) as { caption: string; hashtags: string[] };
  return { caption: r.caption.slice(0, 2000), hashtags: r.hashtags.map(h => '#' + h.replace(/^#/, '').replace(/\s+/g, '')).slice(0, 10).join(' ') };
}
export async function writeTips(stats: unknown, shop: string) {
  const res = await generateResponse({ model: 'google/gemini-3.1-flash-lite', instructions: 'Je bent een vriendelijke webshopcoach. Geef precies 3 korte, concrete tips in eenvoudig Nederlands op basis van de cijfers. Geen jargon. Verzin geen cijfers.', input: [{ role: 'user', content: `Winkel: ${shop}. Cijfers van de laatste 30 dagen (JSON): ${JSON.stringify(stats)}` }], text: { format: { type: 'json_schema', name: 'tips', strict: true, schema: { type: 'object', additionalProperties: false, required: ['tips'], properties: { tips: { type: 'array', items: { type: 'string' } } } } } } });
  return (JSON.parse(textOf(res)) as { tips: string[] }).tips.slice(0, 3);
}
/** Creates today's draft for a shop using a service client; picks the product posted longest ago. */
export async function createDailyPost(shopId: string, auto: boolean) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const { data: existing } = await sb.from('social_posts').select('id').eq('shop_id', shopId).eq('post_date', today).maybeSingle();
  if (existing) return { skipped: true as const };
  const [{ data: shop }, { data: products }, { data: posts }] = await Promise.all([
    sb.from('shops').select('name,niche,language').eq('id', shopId).single(),
    sb.from('products').select('id,name,description,price_cents').eq('shop_id', shopId).eq('active', true).eq('is_affiliate', false).limit(500),
    sb.from('social_posts').select('product_id,created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(200),
  ]);
  if (!shop || !products?.length) return { skipped: true as const };
  const recent = new Set((posts ?? []).map(p => p.product_id));
  const product = products.find(p => !recent.has(p.id)) ?? products[Math.floor(Math.random() * products.length)]!;
  const text = await writeCaption({ shop: shop.name, niche: shop.niche, language: shop.language, product: product.name, description: product.description, price: `€ ${(product.price_cents / 100).toFixed(2)}` });
  const { data, error } = await sb.from('social_posts').insert({ shop_id: shopId, product_id: product.id, caption: text.caption, hashtags: text.hashtags, status: auto ? 'goedgekeurd' : 'concept', post_date: today }).select('id').single();
  if (error) throw new Error('Post opslaan mislukt');
  return { skipped: false as const, id: data.id };
}
