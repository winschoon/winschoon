import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { safeLogoSvg, vectorPackSchema } from './logo';
import { svgDataUri } from './format';

export const previewLogo = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),instruction:z.string().trim().min(3).max(500)}).parse(d)).handler(async({context,data})=>{
  const {data:shop}=await context.supabase.from('shops').select('id,owner_id,name,niche,primary_color,accent_color,logo_variants').eq('id',data.shopId).maybeSingle();
  const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});
  if(!shop||(shop.owner_id!==context.userId&&!admin)) throw new Error('Geen toegang');
  const {generateLogo}=await import('./logo.server');
  let current: unknown = shop.logo_variants;
  // Supply actual current vector artwork, not merely asset URLs, when refining.
  if(current && typeof current==='object' && !Array.isArray(current) && 'markLight' in current) {
    const source = current['markLight'];
    if(typeof source==='string' && source.startsWith('/__l5e/assets-v1/')) {
      const response=await fetch(new URL(source,'https://winschoon.lovable.app'));
      if(response.ok) current={...current,markLight:(await response.text()).slice(0,40000)};
    }
  }
  try { return await generateLogo({...shop,instruction:data.instruction,current}); }
  catch(e) { console.error('Logo preview failed',e); throw new Error('Het logo kon niet worden gemaakt. Je beschrijving blijft bewaard; probeer later opnieuw.'); }
});

export const saveLogo = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid(),vectors:vectorPackSchema,png:z.string().max(3_000_000)}).parse(d)).handler(async({context,data})=>{
  const sb=context.supabase;
  const {data:shop}=await sb.from('shops').select('id,owner_id').eq('id',data.shopId).maybeSingle();
  const {data:admin}=await sb.rpc('has_role',{_user_id:context.userId,_role:'admin'});
  if(!shop||(shop.owner_id!==context.userId&&!admin)) throw new Error('Geen toegang');
  const vectors={markLight:safeLogoSvg(data.vectors.markLight),markDark:safeLogoSvg(data.vectors.markDark),lockupLight:safeLogoSvg(data.vectors.lockupLight),lockupDark:safeLogoSvg(data.vectors.lockupDark)};
  const bytes=Uint8Array.from(atob(data.png),c=>c.charCodeAt(0));
  const pngHeader=[137,80,78,71,13,10,26,10];
  const view=new DataView(bytes.buffer);
  if(bytes.length<24||!pngHeader.every((b,i)=>bytes[i]===b)||view.getUint32(16)!==512||view.getUint32(20)!==512) throw new Error('Google-logo moet 512 × 512 PNG zijn');
  const path=`${shop.id}/${crypto.randomUUID()}.png`;
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {error:upload}=await supabaseAdmin.storage.from('shop-media').upload(path,bytes,{contentType:'image/png'});
  if(upload) throw new Error('Logo uploaden mislukt');
  const pack={markLight:svgDataUri(vectors.markLight),markDark:svgDataUri(vectors.markDark),lockupLight:svgDataUri(vectors.lockupLight),lockupDark:svgDataUri(vectors.lockupDark),png:`/media/${path}`};
  const {error}=await sb.from('shops').update({logo_variants:pack,logo_svg:vectors.markLight,logo_url:null}).eq('id',shop.id);
  if(error) throw new Error('Logo opslaan mislukt');
  return {ok:true};
});