import { describe, it, expect } from 'vitest';
import { appManifest, publicOfflinePath, refuseAppWorker, safePushEndpoint } from '@/lib/pwa';

describe('Shop and platform apps', () => {
  it('gives each shop its own name, logo, identity and launch address', () => {
    const a = appManifest({ slug: 'leeshoek', name: 'Leeshoek', primary_color: '#157568' });
    const b = appManifest({ slug: 'badnest', name: 'Badnest', primary_color: '#654321' });
    expect(a.name).toBe('Leeshoek'); expect(a.id).toBe('/s/leeshoek');
    expect(a.start_url).toBe('/s/leeshoek/'); expect(a.scope).toBe('/s/leeshoek/');
    expect(a.icons[0]?.src).toBe('/s/leeshoek/app-icon.png'); expect(a.display).toBe('standalone');
    expect(b.id).not.toBe(a.id); expect(b.icons[0]?.src).not.toBe(a.icons[0]?.src);
  });
  it('makes the owner platform independently installable', () => {
    const app = appManifest(); expect(app.name).toBe('WINSCHOON'); expect(app.start_url).toBe('/'); expect(app.icons[0]?.sizes).toBe('512x512');
  });
  it('never activates offline app caches in previews, development or frames', () => {
    for (const host of ['id-preview--project.lovable.app', 'preview-v2--project.gpt-eng.com', 'project--id-dev.lovable.app', 'example.lovableproject.com', 'beta.lovable.dev', 'localhost']) expect(refuseAppWorker(host, true, false, false)).toBe(true);
    expect(refuseAppWorker('winschoon.lovable.app', true, false, false)).toBe(false);
    expect(refuseAppWorker('shop.example.com', true, false, false)).toBe(false);
    expect(refuseAppWorker('shop.example.com', false, false, false)).toBe(true);
    expect(refuseAppWorker('shop.example.com', true, true, false)).toBe(true);
    expect(refuseAppWorker('shop.example.com', true, false, true)).toBe(true);
  });
  it('caches storefronts and product pages, never private pages or downloads', () => {
    expect(publicOfflinePath('/s/leeshoek/')).toBe(true); expect(publicOfflinePath('/s/leeshoek/p/boeklamp')).toBe(true);
    for (const path of ['/dashboard', '/beheer/shop', '/admin', '/auth', '/media/private.pdf', '/~oauth', '/s/leeshoek/bibliotheek/book/lezen']) expect(publicOfflinePath(path)).toBe(false);
  });
  it('only sends opt-in push to trusted HTTPS notification services', () => {
    expect(safePushEndpoint('https://fcm.googleapis.com/fcm/send/a')).toBe(true); expect(safePushEndpoint('https://web.push.apple.com/a')).toBe(true);
    for (const endpoint of ['http://fcm.googleapis.com/a', 'https://localhost/a', 'https://fcm.googleapis.com.evil.test/a', 'https://fcm.googleapis.com:8443/a', 'https://user@fcm.googleapis.com/a', 'https://169.254.169.254/a']) expect(safePushEndpoint(endpoint)).toBe(false);
  });
});