export function refuseAppWorker(host: string, production: boolean, embedded: boolean, disabled: boolean) {
  const h = host.toLowerCase();
  return !production || embedded || disabled || h === 'localhost' || h === '127.0.0.1' ||
    /(?:^|\.)lovableproject(?:-dev)?\.com$/.test(h) || /(?:^|\.)beta\.lovable\.dev$/.test(h) ||
    (/\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h) &&
      (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(h.split('.')[0] ?? '') || /^project--.+-dev$/.test(h.split('.')[0] ?? '')));
}

export function publicOfflinePath(path: string) {
  return /^\/s\/[^/]+\/?$/.test(path) || /^\/s\/[^/]+\/p\/[^/]+\/?$/.test(path);
}

export function appManifest(shop?: { slug: string; name: string; primary_color: string }) {
  const base = shop ? `/s/${shop.slug}` : '/';
  const icon = shop ? `${base}/app-icon.png` : '/app-icon.png';
  return {
    id: base, name: shop?.name ?? 'WINSCHOON', short_name: (shop?.name ?? 'WINSCHOON').slice(0, 24),
    lang: 'nl', start_url: shop ? `${base}/` : '/', scope: shop ? `${base}/` : '/', display: 'standalone',
    theme_color: shop?.primary_color ?? '#157568', background_color: '#ffffff',
    icons: [{ src: icon, sizes: '512x512', type: 'image/png', purpose: 'any' }],
  };
}

export function safePushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
      (u.hostname === 'fcm.googleapis.com' || u.hostname === 'updates.push.services.mozilla.com' ||
       u.hostname === 'web.push.apple.com' || u.hostname === 'wns.windows.com' || u.hostname.endsWith('.notify.windows.com'));
  } catch { return false; }
}