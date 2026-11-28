import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isPlatformOwner, metricSchema } from './quality';
export const getQualityMetrics=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid().optional()}).parse(d)).handler(async({context,data})=>{
  const {data:rows,error}=await context.supabase.rpc('shop_quality_metrics',data.shopId?{_shop:data.shopId}:{});
  if(error) throw new Error('Geen toegang tot deze winkelstatistieken.');
  return z.array(metricSchema).parse(rows);
});
export const checkShopQuality=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  const [{data:shop},{data:role},{data:{user}}]=await Promise.all([context.supabase.from('shops').select('owner_id').eq('id',data.shopId).maybeSingle(),context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'}),context.supabase.auth.getUser()]);
  if(!shop || (shop.owner_id!==context.userId && !isPlatformOwner(user?.email,role===true,!!user?.email_confirmed_at))) throw new Error('Geen toegang.');
  const {runQualityCheck}=await import('./quality.server');
  return runQualityCheck(data.shopId);
});
