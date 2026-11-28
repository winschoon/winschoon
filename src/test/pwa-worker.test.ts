import { describe, it, expect } from 'vitest';
import { mkdir, mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateSW } from 'workbox-build';
import { appWorkboxOptions } from '@/lib/pwa-worker';

describe('Generated offline worker', () => {
  it('generates a shell worker without TanStack client/ URL prefixes or index fallback', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'winschoon-worker-'));
    try {
      await mkdir(join(directory, 'assets'));
      await writeFile(join(directory, 'assets', 'shell-12345678.js'), 'console.log("public shell");');
      await writeFile(join(directory, 'offline.html'), '<html lang="nl"><h1>Offline</h1></html>');
      await writeFile(join(directory, 'push-events.js'), '// Messaging only');
      const result = await generateSW({ ...appWorkboxOptions, globDirectory: directory, swDest: join(directory, 'sw.js'), mode: 'development' });
      const source = await readFile(join(directory, 'sw.js'), 'utf8');
      expect(result.count).toBe(3);
      expect(source).toContain('offline.html'); expect(source).toContain('NetworkFirst');
      expect(source).not.toContain('client/assets/'); expect(source).not.toContain('createHandlerBoundToURL("index.html")');
      expect(appWorkboxOptions.navigateFallback).toBeNull();
    } finally { await rm(directory, { recursive: true, force: true }); }
  }, 30000);
  it('uses network-first public pages and never caches account navigations', () => {
    const rules = appWorkboxOptions.runtimeCaching;
    expect(rules?.[0]?.handler).toBe('NetworkFirst');
    expect(rules?.[0]?.options?.fetchOptions?.credentials).toBe('omit');
    expect(rules?.[1]?.handler).toBe('NetworkOnly');
    expect(rules?.[0]?.options?.cacheName).toBeUndefined();
  });
});