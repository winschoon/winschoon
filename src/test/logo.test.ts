import {describe,it,expect} from 'vitest';
import {logoPack,safeLogoSvg} from '@/lib/logo';
import {shopHead} from '@/lib/shop-identity';
describe('Shop logo identity',()=>{
  it('uses a dedicated PNG for Google and a separate favicon symbol',()=>{
    const shop={slug:'boekenbaai',name:'Leeshoek',verified_domain:null,slogan:null,about:null,logo_url:null,contact_email:null,google_verification:null,title_template:'{page} | {shop}'};
    const head=shopHead(shop,'Leeshoek');const org=JSON.parse(head.scripts[0]?.children??'[]')[0];
    expect(org.logo).toBe('https://webshop.winschoon.com/s/boekenbaai/logo.png');
    expect(head.links[1]?.href).toBe('https://webshop.winschoon.com/s/boekenbaai/favicon.svg');
  });
  it('rejects active SVG and external references',()=>{
    expect(()=>safeLogoSvg('<svg viewBox="0 0 64 64"><script>alert(1)</script></svg>')).toThrow();
    expect(()=>safeLogoSvg('<svg viewBox="0 0 64 64"><path onclick="alert(1)"/></svg>')).toThrow();
    expect(()=>safeLogoSvg('<svg viewBox="0 0 64 64"><image href="https://example.com/x"/></svg>')).toThrow();
    expect(safeLogoSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M1 1L4 4"/></svg>')).toContain('M1 1L4 4');
  });
  it('requires all coordinated light/dark and Google versions',()=>{
    expect(logoPack({markLight:'/__l5e/assets-v1/test.svg'})).toBeNull();
    const svg='/__l5e/assets-v1/test.svg';expect(logoPack({markLight:svg,markDark:svg,lockupLight:svg,lockupDark:svg,png:'/__l5e/assets-v1/test.png'})).not.toBeNull();
  });
});