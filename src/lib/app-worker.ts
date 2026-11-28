import { refuseAppWorker } from './pwa';

export function appWorkerAllowed() {
  return typeof window !== 'undefined' && !refuseAppWorker(window.location.hostname, import.meta.env.PROD,
    window.self !== window.top, new URLSearchParams(window.location.search).get('sw') === 'off');
}

export async function registerAppWorker() {
  if (!('serviceWorker' in navigator)) return null;
  if (!appWorkerAllowed()) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter(r => {
      const worker = r.active ?? r.waiting ?? r.installing;
      return worker && new URL(worker.scriptURL).pathname === '/sw.js';
    }).map(r => r.unregister()));
    return null;
  }
  const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  void registration.update().catch(() => undefined);
  const cache = await caches.open(`workbox-runtime-${registration.scope}`);
  const path = window.location.pathname;
  const { publicOfflinePath } = await import('./pwa');
  if (publicOfflinePath(path) && !(await cache.match(path))) {
    // Public storefront SSR uses anonymous reads; never cache owner pages or bearer requests.
    try {
      const response = await fetch(path, { credentials: 'omit' });
      if (response.ok) await cache.put(path, response);
    } catch { /* Offline already; keep the last public copy. */ }
  }
  return registration;
}