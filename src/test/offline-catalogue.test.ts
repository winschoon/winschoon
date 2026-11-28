import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { offlineCatalogue } from '@/lib/offline-catalogue';
vi.mock('@/lib/app-worker', () => ({ appWorkerAllowed: () => true }));
const copies = new Map<string, Response>();
beforeEach(() => {
  copies.clear();
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('caches', { open: async () => ({
    match: async (url: string) => copies.get(url)?.clone(),
    put: async (url: string, response: Response) => { copies.set(url, response); },
    keys: async () => [...copies.keys()],
    delete: async (url: string) => copies.delete(url),
  }) });
});
afterEach(() => vi.unstubAllGlobals());
describe('Public offline catalogue', () => {
  it('reads an already saved public product catalogue without internet', async () => {
    const read = vi.fn(async () => ({ shop: { slug: 'leeshoek' }, products: [{ name: 'Boeklamp', price_cents: 995 }] }));
    await offlineCatalogue('shop', 'leeshoek', read);
    vi.stubGlobal('navigator', { onLine: false });
    const result = await offlineCatalogue('shop', 'leeshoek', read);
    expect(read).toHaveBeenCalledTimes(1);
    expect(result.products[0]?.price_cents).toBe(995);
  });
  it('keeps separate shops separate and refuses a page not previously saved', async () => {
    await offlineCatalogue('shop', 'leeshoek', async () => ({ shop: 'Leeshoek' }));
    vi.stubGlobal('navigator', { onLine: false });
    const onlineRead = vi.fn(async () => ({ shop: 'Badnest' }));
    await expect(offlineCatalogue('shop', 'badnest', onlineRead)).rejects.toThrow();
    expect(onlineRead).not.toHaveBeenCalled();
  });
});