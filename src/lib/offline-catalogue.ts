import { appWorkerAllowed } from './app-worker';
const PUBLIC_CACHE = 'winschoon-public-catalogue-v1';
type Kind = 'shop' | 'shop-shell' | 'shop-product' | 'library' | 'library-product' | 'related' | 'page';

export async function offlineCatalogue<T>(kind: Kind, key: string, read: () => Promise<T>): Promise<T> {
  if (typeof window === 'undefined' || !appWorkerAllowed() || !('caches' in window)) return read();
  const cache = await caches.open(PUBLIC_CACHE);
  const url = new URL(`/__public-offline/${kind}/${encodeURIComponent(key)}`, window.location.origin).href;
  if (!navigator.onLine) {
    const saved = await cache.match(url);
    if (saved) return saved.json() as Promise<T>;
    throw new Error('Deze pagina is nog niet offline beschikbaar. Maak verbinding om deze te openen.');
  }
  const value = await read();
  try {
    await cache.put(url, new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } }));
    const entries = await cache.keys();
    await Promise.all(entries.slice(0, Math.max(0, entries.length - 60)).map(entry => cache.delete(entry)));
  } catch { /* Storage limits must not break shopping. */ }
  return value;
}