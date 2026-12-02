import { SITE_URL } from '@/lib/shop-identity';
import { z } from 'zod';
export const qualitySchema = z.object({ started_at: z.string(), finished_at: z.string().nullable(), health_status: z.enum(['pending','healthy','broken','error']), checked_pages: z.number(), failed_pages: z.array(z.object({ path: z.string(), status: z.number().nullable() })), performance: z.number().nullable(), seo: z.number().nullable(), accessibility: z.number().nullable(), pagespeed_error: z.string().nullable(), scored_at:z.string().nullable().optional() });
export const metricSchema = z.object({ shop_id:z.string(),slug:z.string(),name:z.string(),published:z.boolean(),visitors_today:z.number(),visitors_7:z.number(),visitors_30:z.number(),orders_today:z.number(),orders_7:z.number(),orders_30:z.number(),revenue_today:z.number(),revenue_7:z.number(),revenue_30:z.number(),top_product:z.string().nullable(),quality:qualitySchema.nullable() });
export type QualityMetric = z.infer<typeof metricSchema>;
export function isPlatformOwner(email: string | undefined, role: boolean, verified: boolean) { return email?.toLowerCase()==='shop@winschoon.com' && role && verified; }
export function amsterdamDay(date=new Date()) { return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(date); }
export function conversion(orders:number,visitors:number) { return visitors ? Math.round(orders/visitors*1000)/10 : 0; }
export function healthState(q:QualityMetric['quality'],now=Date.now()) { if(!q?.finished_at || now-Date.parse(q.finished_at)>36*3600000) return 'unknown'; return q.health_status==='healthy'?'active':q.health_status==='broken'?'broken':'unknown'; }
export function pageSpeedScores(value:unknown) {
  const result=z.object({lighthouseResult:z.object({categories:z.object({performance:z.object({score:z.number().min(0).max(1)}),seo:z.object({score:z.number().min(0).max(1)}),accessibility:z.object({score:z.number().min(0).max(1)})})})}).safeParse(value);
  if(!result.success) return null;
  const c=result.data.lighthouseResult.categories;
  return {performance:Math.round(c.performance.score*100),seo:Math.round(c.seo.score*100),accessibility:Math.round(c.accessibility.score*100)};
}
export function homepagePageSpeedUrl(slug:string,key?:string) {
  const url=new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  url.searchParams.set('url',`${SITE_URL}/s/${encodeURIComponent(slug)}`);
  url.searchParams.set('strategy','mobile');
  for(const category of ['performance','seo','accessibility'])url.searchParams.append('category',category);
  if(key)url.searchParams.set('key',key);
  return url;
}
export function withStoredScores(quality:QualityMetric['quality'],stored:{performance:number|null;seo:number|null;accessibility:number|null;scored_at:string|null;last_error:string|null}|undefined) {
  if(!quality||!stored)return quality;
  return {...quality,performance:stored.performance,seo:stored.seo,accessibility:stored.accessibility,scored_at:stored.scored_at,pagespeed_error:stored.last_error};
}
