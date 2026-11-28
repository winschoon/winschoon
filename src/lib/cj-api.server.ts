import { z } from 'zod';
import { retryAfterSeconds } from './cj-recovery';
const BASE = 'https://developers.cjdropshipping.com/api2.0/v1/';
export class CjError extends Error { constructor(public status: number, public cjCode: number, public retryAt: string | null = null) { super(`CJ request failed (${status}/${cjCode})`); } }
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
// The database owns account-wide spacing and cooldown across invocations.
async function request(path: string, token?: string, body?: unknown, runId?: string) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const digest = runId ? await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([runId,path,body ?? null]))) : null;
  const jobId = digest ? Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('') : null;
  if (jobId && runId) {
    const { data: saved, error } = await sb.from('cj_request_jobs').select('*').eq('id',jobId).maybeSingle();
    if(error) throw new Error('CJ request queue unavailable');
    if(saved?.status==='completed') return saved.response;
    if(saved?.retry_at && Date.parse(saved.retry_at)>Date.now()) throw new CjError(429,429,saved.retry_at);
    const queued = await sb.from('cj_request_jobs').upsert({id:jobId,run_id:runId,status:'pending',attempts:(saved?.attempts??0)+1});
    if(queued.error) throw new Error('CJ request queue save failed');
  }
  const slot = await sb.rpc('cj_request_slot');
  if(slot.error) throw new Error('CJ throttle unavailable');
  const wait = Math.max(0,Date.parse(slot.data)-Date.now());
  if(wait>1100) throw new CjError(429,429,slot.data);
  if(wait) await new Promise(resolve=>setTimeout(resolve,wait));
  let res: Response;
  try { res = await fetch(BASE + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { 'CJ-Access-Token': token } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); }
  catch { throw new CjError(0,0); }
  const raw: unknown = await res.json().catch(() => null);
  const envelope = z.object({ code: z.number(), result: z.boolean().optional(), data: z.unknown().optional(), message:z.string().optional() }).safeParse(raw);
  const limited = res.status===429 || (envelope.success && (envelope.data.code===1600200 || (envelope.data.code!==200 && /too frequent|rate limit|too many|frequency/i.test(envelope.data.message??''))));
  if(limited) {
    const retry = await sb.rpc('cj_request_backoff',{_seconds:retryAfterSeconds(res.headers.get('retry-after'))});
    if(retry.error) throw new Error('CJ cooldown save failed');
    if(jobId) await sb.from('cj_request_jobs').update({status:'retry',retry_at:retry.data}).eq('id',jobId);
    throw new CjError(429,envelope.success?envelope.data.code:0,retry.data);
  }
  if (!res.ok || !envelope.success || envelope.data.code !== 200 || envelope.data.result === false) throw new CjError(res.status, envelope.success ? envelope.data.code : 0);
  await sb.from('cj_request_state').update({failures:0,retry_at:null}).eq('key','account');
  if(jobId) {
    const saved=await sb.from('cj_request_jobs').update({response:z.json().parse(envelope.data.data ?? null),status:'completed',retry_at:null}).eq('id',jobId);
    if(saved.error)throw new Error('CJ checkpoint save failed');
  }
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
export function cjRequest(path: string, token: string, body?: unknown, runId?: string) { return request(path, token, body, runId); }
export async function withCjLease<T>(work: () => Promise<T>) {
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server'); const owner = crypto.randomUUID();
  const { data: acquired, error } = await sb.rpc('cj_acquire_lease', { p_key: 'worker', p_owner: owner, p_seconds: 900 });
  if (error || !acquired) return { busy: true as const };
  try { return await work(); } finally { await sb.from('cj_runtime').update({ lease_until: null, lease_owner: null }).eq('key','worker').eq('lease_owner',owner); }
}