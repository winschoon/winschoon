import {shopAccess} from './shop-access';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { metricSchema, withStoredScores } from './quality';
export const getQualityMetrics=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid().optional()}).parse(d)).handler(async({context,data})=>{
  const {data:rows,error}=await context.supabase.rpc('shop_quality_metrics',data.shopId?{_shop:data.shopId}:{});
  if(error) throw new Error('Geen toegang tot deze winkelstatistieken.');
  const metrics=z.array(metricSchema).parse(rows);
  if(!metrics.length)return metrics;
  const {data:stored,error:scoreError}=await context.supabase.from('shop_pagespeed').select('shop_id,performance,seo,accessibility,scored_at,last_error').in('shop_id',metrics.map(r=>r.shop_id));
  if(scoreError)throw new Error('PageSpeed-resultaten konden niet worden opgehaald.');
  return metrics.map(r=>({...r,quality:withStoredScores(r.quality,stored?.find(s=>s.shop_id===r.shop_id))}));
});
export const checkShopQuality=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({shopId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  await shopAccess(context.supabase,data.shopId,'edit');
  const {runQualityCheck}=await import('./quality.server');
  return runQualityCheck(data.shopId);
});
