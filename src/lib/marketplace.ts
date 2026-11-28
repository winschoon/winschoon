import { z } from 'zod';
import {logoPack} from './logo';
export const listingInput = z.object({ shopId:z.string().uuid(), price:z.number().int().min(1).max(1_000_000_000), summary:z.string().trim().max(2000), listed:z.boolean() });
export const marketRowSchema=z.object({id:z.string().uuid(),shop_id:z.string().uuid(),name:z.string(),slug:z.string(),niche:z.string().nullable(),created_at:z.string(),logo_url:z.string().nullable(),logo_svg:z.string().nullable(),logo_variants:z.unknown().transform(logoPack),primary_color:z.string(),asking_price_cents:z.number(),summary:z.string(),products:z.number(),visitors_90:z.number(),revenue_90:z.number()});
export type MarketRow=z.infer<typeof marketRowSchema>;
export function shopAgeDays(created:string,now=new Date()) { return Math.max(0,Math.floor((now.getTime()-Date.parse(created))/86400000)); }
export function canApproveTransfer(status:string,buyerId:string|null) { return status==='accepted' && !!buyerId; }
