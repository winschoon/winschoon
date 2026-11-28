import { amsterdamDay, pageSpeedScores } from './quality';
import { shopBase } from './shop-identity';
import { publicClient } from './public.server';

async function checkPage(url:string):Promise<number|null> {
  try {
    let current=url;
    for(let redirects=0;redirects<3;redirects++) {
      const r=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{'User-Agent':'Winschoon-Health/1.0'}});
      await r.body?.cancel();
      if(r.status>=300 && r.status<400) { const location=r.headers.get('location'); if(!location)return r.status; const next=new URL(location,current); if(next.origin!==new URL(url).origin)return r.status; current=next.href; continue; }
      return r.status;
    }
    return 310;
  } catch { return null; }
}
export async function runQualityCheck(shopId:string) {
  const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');
  const {data:shop,error}=await sb.from('shops').select('id,slug,verified_domain,published').eq('id',shopId).maybeSingle();
  if(error||!shop||!shop.published) return {ok:false,message:'Winkel is niet gepubliceerd.'};
  const day=amsterdamDay();
  const {data:claim,error:claimError}=await sb.from('shop_quality_checks').insert({shop_id:shopId,check_day:day}).select('id').single();
  if(claimError || !claim) { if(claimError?.code==='23505') return {ok:true,message:'De controle voor vandaag bestaat al.'}; throw new Error('Controle kon niet worden gestart.'); }
  try {
    const pub=publicClient();
    const [products,pages]=await Promise.all([pub.from('products').select('slug').eq('shop_id',shopId).order('id').limit(10),pub.from('pages').select('slug').eq('shop_id',shopId).order('id').limit(10)]);
    if(products.error||pages.error) throw new Error('Publieke pagina’s konden niet worden opgehaald.');
    const base=shopBase(shop);
    const paths=['','/zoeken','/sitemap.xml','/robots.txt',...(products.data??[]).map(p=>`/p/${p.slug}`),...(pages.data??[]).map(p=>`/pagina/${p.slug}`)];
    const health=async()=>{
      const failures:{path:string;status:number|null}[]=[];
      for(let i=0;i<paths.length;i+=4) {
        const batch=await Promise.all(paths.slice(i,i+4).map(async path=>({path:`/s/${shop.slug}${path}`,status:await checkPage(base+path)})));
        failures.push(...batch.filter(r=>r.status===null||r.status<200||r.status>=400||r.status===310));
      }
      return failures;
    };
    const speed=async()=>{
      try {
        const url=new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed'); url.searchParams.set('url',base); url.searchParams.set('strategy','mobile'); for(const c of ['performance','seo','accessibility'])url.searchParams.append('category',c);
        const r=await fetch(url,{signal:AbortSignal.timeout(25000)}); const json:unknown=await r.json();
        const scores=r.ok?pageSpeedScores(json):null;
        return {scores,error:scores?null:r.status===429?'Google PageSpeed: dagelijks quotum bereikt.':r.ok?'Google heeft geen volledige scores teruggegeven.':`Google PageSpeed niet beschikbaar (HTTP ${r.status}).`};
      } catch { return {scores:null,error:'Google PageSpeed reageerde niet op tijd.'}; }
    };
    const [failures,psi]=await Promise.all([health(),speed()]);
    const {error:saveError}=await sb.from('shop_quality_checks').update({health_status:failures.length?'broken':'healthy',checked_pages:paths.length,failed_pages:failures,...(psi.scores??{}),pagespeed_error:psi.error,finished_at:new Date().toISOString()}).eq('id',claim.id);
    if(saveError)throw new Error('Resultaten konden niet worden opgeslagen.');
    return {ok:true,message:'Dagelijkse controle opgeslagen.'};
  } catch {
    await sb.from('shop_quality_checks').update({health_status:'error',pagespeed_error:'Controle mislukt; er zijn geen scores beschikbaar.',finished_at:new Date().toISOString()}).eq('id',claim.id);
    return {ok:false,message:'Controle mislukt.'};
  }
}
