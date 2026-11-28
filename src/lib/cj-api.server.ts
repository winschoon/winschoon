import { z } from 'zod';
const BASE = 'https://developers.cjdropshipping.com/api2.0/v1/';
export class CjError extends Error { constructor(public status: number, public cjCode: number) { super(`CJ request failed (${status}/${cjCode})`); } }
const tokensSchema = z.object({ accessToken: z.string().min(1), refreshToken: z.string().min(1), accessTokenExpiryDate: z.string(), refreshTokenExpiryDate: z.string() });
async function encryptionKey() {
  const value = process.env['CJ_TOKEN_ENCRYPTION_KEY']; if (!value) throw new Error('CJ encryption is not configured');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt','decrypt']);
}
async function seal(value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await encryptionKey(), new TextEncoder().encode(JSON.stringify(value))));
  return btoa(String.fromCharCode(...iv, ...encrypted));
}
async function unseal(value: string) {
  const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0,12) }, await encryptionKey(), bytes.slice(12));
  return tokensSchema.parse(JSON.parse(new TextDecoder().decode(plain)));
}
// Every integration entry point holds the shared account lease; space requests to respect CJ's 1 QPS.
let lastCall = 0;
async function request(path: string, token?: string, body?: unknown) {
  const wait = Math.max(0, 1100 - (Date.now() - lastCall)); if (wait) await new Promise(resolve => setTimeout(resolve, wait)); lastCall = Date.now();
  let res: Response;
  try { res = await fetch(BASE + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'CJ-Access-Token': token } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); }
  catch { throw new CjError(0,0); }
  const envelope = z.object({ code: z.number(), result: z.boolean().optional(), data: z.unknown() }).safeParse(await res.json().catch(() => null));
  if (!res.ok || !envelope.success || envelope.data.code !== 200 || envelope.data.result === false) throw new CjError(res.status, envelope.success ? envelope.data.code : 0);
  return envelope.data.data;
}
export async function getCjToken() {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const { data: cache, error } = await sb.from('cj_runtime').select('*').eq('key','account').single(); if (error) throw new Error('CJ cache unavailable');
  if (cache.encrypted_value && cache.expires_at && Date.parse(cache.expires_at) > Date.now() + 86400000) return (await unseal(cache.encrypted_value)).accessToken;
  const key = process.env['CJ_API_KEY']; if (!key) throw new Error('CJ key is not configured');
  const old = cache.encrypted_value ? await unseal(cache.encrypted_value) : null;
  const raw = old && Date.parse(old.refreshTokenExpiryDate) > Date.now() ? await request('authentication/refreshAccessToken', undefined, { refreshToken: old.refreshToken }) : await request('authentication/getAccessToken', undefined, { apiKey: key });
  const tokens = tokensSchema.parse(raw);
  const result = await sb.from('cj_runtime').update({ encrypted_value: await seal(tokens), expires_at: tokens.accessTokenExpiryDate, refresh_expires_at: tokens.refreshTokenExpiryDate }).eq('key','account'); if (result.error) throw new Error('CJ cache save failed');
  return tokens.accessToken;
}
export function cjRequest(path: string, token: string, body?: unknown) { return request(path, token, body); }
export async function withCjLease<T>(work: () => Promise<T>) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server'); const owner = crypto.randomUUID();
  const { data: acquired, error } = await sb.rpc('cj_acquire_lease', { p_key: 'worker', p_owner: owner, p_seconds: 900 });
  if (error || !acquired) return { busy: true as const };
  try { return await work(); } finally { await sb.from('cj_runtime').update({ lease_until: null, lease_owner: null }).eq('key','worker').eq('lease_owner',owner); }
}