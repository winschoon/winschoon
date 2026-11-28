import { p256 } from '@noble/curves/nist.js';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { safePushEndpoint } from './pwa';

export async function pushKeys(seed: string) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed)));
  const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return { subject: 'mailto:shop@winschoon.com', privateKey: encode(digest), publicKey: encode(p256.getPublicKey(digest, false)) };
}

export async function deliverOffer(seed: string, subscription: { endpoint: string; p256dh: string; auth: string }, data: { title: string; body: string; url: string; icon: string; shop: string }) {
  if (!safePushEndpoint(subscription.endpoint)) return { ok: false, expired: true };
  const payload = await buildPushPayload({ data: JSON.stringify(data), options: { ttl: 3600 } }, {
    endpoint: subscription.endpoint, expirationTime: null, keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  }, await pushKeys(seed));
  const result = await fetch(subscription.endpoint, { ...payload, redirect: 'error', signal: AbortSignal.timeout(10000) });
  return { ok: result.ok, expired: result.status === 404 || result.status === 410 };
}