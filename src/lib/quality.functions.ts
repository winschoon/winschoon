import {shopAccess} from './shop-access';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { metricSchema } from './quality';
export const getQualityMetrics=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid().optional()}).parse(d)).handler(async({context,data})=>{
  const {data:rows,error}=await context.supabase.rpc('shop_quality_metrics',data.shopId?{_shop:data.shopId}:{});
  if(error) throw new Error('Geen toegang tot deze winkelstatistieken.');
  return z.array(metricSchema).parse(rows);
});
export const checkShopQuality=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  await shopAccess(context.supabase,data.shopId,'edit');
  const {runQualityCheck}=await import('./quality.server');
  return runQualityCheck(data.shopId);
});
