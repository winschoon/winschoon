import {describe,it,expect} from 'vitest';
import {amsterdamDay,conversion,healthState,isPlatformOwner,pageSpeedScores} from '@/lib/quality';
describe('Quality and owner control',()=>{
  it('restricts platform access to verified shop@winschoon.com',()=>{expect(isPlatformOwner('shop@winschoon.com',true,true)).toBe(true);expect(isPlatformOwner('other@example.com',true,true)).toBe(false);expect(isPlatformOwner('shop@winschoon.com',false,true)).toBe(false);expect(isPlatformOwner('shop@winschoon.com',true,false)).toBe(false);});
  it('uses Amsterdam calendar dates',()=>{expect(amsterdamDay(new Date('2026-11-28T23:30:00Z'))).toBe('2026-11-29');expect(amsterdamDay(new Date('2026-07-28T22:30:00Z'))).toBe('2026-07-29');});
  it('calculates conversion and handles no visitors',()=>{expect(conversion(3,100)).toBe(3);expect(conversion(0,0)).toBe(0);});
  it('never makes up PageSpeed scores when Google refuses',()=>{expect(pageSpeedScores({error:{code:429}})).toBeNull();expect(pageSpeedScores({lighthouseResult:{categories:{performance:{score:.91},seo:{score:.95},accessibility:{score:.93}}}})).toEqual({performance:91,seo:95,accessibility:93});});
  it('does not show a green health status before any check',()=>expect(healthState(null)).toBe('unknown'));
});
import {productSchema} from '@/lib/product-schema';
describe('Product structured data',()=>{
 it('uses shop-specific canonical URLs and exact euro prices',()=>{const shop={slug:'weekvonkje',name:'Weekvonkje',verified_domain:null,slogan:null,about:null,logo_url:null,contact_email:null,google_verification:null,title_template:'{page} | {shop}'};const p=productSchema(shop,{id:'planner',slug:'weekplanner',name:'Weekplanner',description:null,price_cents:995,image_url:null,category:'Planners',is_digital:true});expect(p.url).toBe('https://winschoon.lovable.app/s/weekvonkje/p/weekplanner');expect(p.offers.price).toBe('9.95');expect(p.offers.priceCurrency).toBe('EUR');});
});
