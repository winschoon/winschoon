import { describe, expect, it } from 'vitest';
import { sameSiteUrl } from '../lib/shop-identity';

describe('shop logo redirects stay on this site', () => {
  it('accepts stored media paths', () => {
    expect(sameSiteUrl('/media/shop/logo.jpg')?.href).toBe('https://webshop.winschoon.com/media/shop/logo.jpg');
  });
  it('refuses other sites', () => {
    for (const value of ['https://evil.example/x.png', '//evil.example/x.png', '/\\evil.example/x', 'javascript:alert(1)', '', null]) expect(sameSiteUrl(value)).toBeNull();
  });
});
