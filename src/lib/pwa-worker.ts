import type { GenerateSWOptions } from 'workbox-build';

// Shared by production generation and isolated worker tests; callbacks must be self-contained.
export const appWorkboxOptions: Omit<GenerateSWOptions, 'globDirectory' | 'swDest'> = {
  navigateFallback: null, cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true,
  globPatterns: ['**/*.{js,css,woff,woff2}', 'offline.html'],
  importScripts: ['/push-events.js'],
  runtimeCaching: [
    { urlPattern: ({ request, url }) => request.mode === 'navigate' && url.origin === self.location.origin &&
      !url.pathname.startsWith('/~oauth') && (/^\/s\/[^/]+\/?$/.test(url.pathname) || /^\/s\/[^/]+\/p\/[^/]+\/?$/.test(url.pathname)),
      handler: 'NetworkFirst', options: { fetchOptions: { credentials: 'omit' }, cacheableResponse: { statuses: [200] }, precacheFallback: { fallbackURL: '/offline.html' } } },
    { urlPattern: ({ request, url }) => request.mode === 'navigate' && !url.pathname.startsWith('/~oauth'),
      handler: 'NetworkOnly', options: { precacheFallback: { fallbackURL: '/offline.html' } } },
    { urlPattern: ({ url }) => url.origin === self.location.origin && /^\/assets\/.*[-.][a-zA-Z0-9_-]{8,}\.(js|css|woff2?)$/.test(url.pathname),
      handler: 'CacheFirst', options: { cacheName: 'winschoon-hashed-assets', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 120, maxAgeSeconds: 2592000 } } },
    { urlPattern: ({ url }) => url.origin === self.location.origin && (/^\/s\/[^/]+\/app-icon\.png$/.test(url.pathname) || /^\/api\/public\/library-image\//.test(url.pathname) || url.pathname.startsWith('/__l5e/assets-v1/')),
      handler: 'NetworkFirst', options: { cacheName: 'winschoon-public-images', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 100, maxAgeSeconds: 604800 } } },
  ],
};