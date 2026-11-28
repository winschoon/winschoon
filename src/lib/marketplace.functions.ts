import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {listingInput,marketRowSchema} from './marketplace';
import {publicClient} from './public.server';
import {isPlatformOwner} from './quality';
export const getMarketplace=createServerFn({method:'GET'}).handler(async()=>{const {data,error}=await publicClient().rpc('market_shop_metrics',{});if(error)throw new Error('Marktplaats laden mislukt');return z.array(marketRowSchema).parse(data);});
export const getMarketAccount=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const sb=context.supabase;
 const {data:role}=await sb.rpc('has_role',{_user_id:context.userId,_role:'admin'});
 const {data:{user}}=await sb.auth.getUser();
 const isAdmin=isPlatformOwner(user?.email,role===true,!!user?.email_confirmed_at);
 const [shops,listings,enquiries,transfers]=await Promise.all([sb.from('shops').select('id,name,published').eq('owner_id',context.userId),sb.from('shop_listings').select('*').order('updated_at',{ascending:false}).limit(100),sb.from('shop_enquiries').select('*').order('created_at',{ascending:false}).limit(100),sb.from('shop_transfers').select('*').order('created_at',{ascending:false}).limit(100)]);
 if(shops.error||listings.error||enquiries.error||transfers.error)throw new Error('Marktgegevens laden mislukt');
 return {shops:shops.data??[],listings:listings.data??[],enquiries:enquiries.data??[],transfers:transfers.data??[],userId:context.userId,isAdmin};
});
export const saveMarketListing=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>listingInput.parse(d)).handler(async({context,data})=>{const r=await context.supabase.rpc('save_shop_listing',{_shop:data.shopId,_price:data.price,_summary:data.summary,_listed:data.listed});if(r.error)throw new Error(r.error.message);return r.data;});
export const contactSeller=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({listingId:z.string().uuid(),message:z.string().trim().min(10).max(2000)}).parse(d)).handler(async({context,data})=>{const r=await context.supabase.rpc('contact_shop_seller',{_listing:data.listingId,_message:data.message});if(r.error)throw new Error(r.error.message);return r.data;});
export const requestTransfer=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({listingId:z.string().uuid(),email:z.string().trim().email().max(200)}).parse(d)).handler(async({context,data})=>{const r=await context.supabase.rpc('request_shop_transfer',{_listing:data.listingId,_email:data.email});if(r.error)throw new Error(r.error.message);return r.data;});
export const respondTransfer=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({id:z.string().uuid(),accept:z.boolean()}).parse(d)).handler(async({context,data})=>{const r=data.accept?await context.supabase.rpc('accept_shop_transfer',{_transfer:data.id}):await context.supabase.rpc('cancel_shop_transfer',{_transfer:data.id});if(r.error)throw new Error(r.error.message);return {ok:true};});
export const approveTransfer=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({id:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
 const {data:role}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});const {data:{user}}=await context.supabase.auth.getUser();
 if(!isPlatformOwner(user?.email,role===true,!!user?.email_confirmed_at))throw new Error('Alleen de platformeigenaar kan overdrachten goedkeuren');
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const r=await sb.rpc('approve_shop_transfer',{_transfer:data.id,_approver:context.userId});if(r.error)throw new Error(r.error.message);return {shopId:r.data};
});
