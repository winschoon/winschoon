import { generateChatCompletion } from '@lovable.dev/ai-gateway';

// Responses-style shim over Chat Completions so every text AI call uses one cheap model.
export const TEXT_MODEL = 'google/gemini-3.1-flash-lite' as const;

type Part = { type: string; text?: string; image_url?: string };
type Req = { model?: string; instructions?: string; input: Array<{ role: string; content: string | Part[] }>; text?: { format?: { type: string; name?: string; schema?: unknown; strict?: boolean } }; [k: string]: unknown };

function toMessages(req: Req) {
  const msgs: Array<Record<string, unknown>> = [];
  if (req.instructions) msgs.push({ role: 'system', content: req.instructions });
  for (const m of req.input) {
    const content = typeof m.content === 'string' ? m.content : m.content.map(p => p.type === 'input_image' ? { type: 'image_url', image_url: { url: p.image_url } } : { type: 'text', text: p.text ?? '' });
    msgs.push({ role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user', content });
  }
  return msgs;
}

export async function generateResponse(req: Req) {
  const f = req.text?.format;
  const payload: Record<string, unknown> = { model: TEXT_MODEL, messages: toMessages(req) };
  if (f?.type === 'json_schema') payload['response_format'] = { type: 'json_schema', json_schema: { name: f.name ?? 'result', schema: f.schema, strict: true } };
  const res = await (generateChatCompletion as unknown as (p: unknown) => Promise<{ choices?: Array<{ message?: { content?: unknown } }> }>)(payload);
  const c = res.choices?.[0]?.message?.content;
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((p: { text?: string }) => p.text ?? '').join('') : '';
  return { output: [{ type: 'message' as const, content: [{ type: 'output_text', text } as { type: 'output_text' | 'refusal'; text: string; refusal?: string }] }] };
}

export async function streamResponse(req: Req) {
  const r = await generateResponse(req);
  const text = r.output[0]?.content[0]?.text ?? '';
  return (async function* () { yield { type: 'response.output_text.delta' as const, delta: text }; })();
}
