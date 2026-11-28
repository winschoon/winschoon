// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { deliverOffer, pushKeys } from '@/lib/app-push.server';
afterEach(() => vi.unstubAllGlobals());
describe('Opt-in offer delivery', () => {
  it('encrypts offers and signs them before contacting the trusted notification provider', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const receiver = await pushKeys('isolated receiver test seed');
    const send = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', send);
    const result = await deliverOffer('isolated sender test seed', {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-only',
      p256dh: receiver.publicKey, auth: Buffer.from(new Uint8Array(16).fill(7)).toString('base64url'),
    }, { title: 'Leeshoek', body: 'Boeklamp aanbieding', url: '/s/leeshoek', icon: '/s/leeshoek/app-icon.png', shop: 'leeshoek' });
    expect(result.ok).toBe(true);
    const request = send.mock.calls[0]?.[1];
    expect(new Headers(request?.headers).get('content-encoding')).toBe('aes128gcm');
    expect(new Headers(request?.headers).get('authorization')).toMatch(/^vapid /);
    expect(request?.redirect).toBe('error');
    expect(request?.body).toBeInstanceOf(Uint8Array);
    if (!(request?.body instanceof Uint8Array)) throw new Error('Encrypted body missing');
    expect(new TextDecoder().decode(request.body)).not.toContain('Boeklamp aanbieding');
  });
  it('never sends a request to an untrusted or private endpoint', async () => {
    const send = vi.fn(); vi.stubGlobal('fetch', send);
    const result = await deliverOffer('test seed', { endpoint: 'https://localhost/private', p256dh: '', auth: '' }, { title: '', body: '', url: '/s/leeshoek', icon: '', shop: 'leeshoek' });
    expect(result.ok).toBe(false); expect(send).not.toHaveBeenCalled();
  });
});