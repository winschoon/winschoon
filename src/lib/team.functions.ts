import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { shopAccess,teamRoleSchema } from './shop-access';
const shopInput=z.object({shopId:z.string().uuid()});
export const getTeam=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(d=>shopInput.parse(d)).handler(async({context,data})=>{
  await shopAccess(context.supabase,data.shopId,'owner');
  const {data:members,error}=await context.supabase.from('shop_team').select('id,email,role,user_id,invited_at,expires_at,accepted_at').eq('shop_id',data.shopId).order('invited_at');
  if(error)throw new Error('Team laden mislukt');
  return {members:members??[],userId:context.userId};
});
export const inviteTeam=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>shopInput.extend({email:z.string().trim().toLowerCase().email().max(200),role:teamRoleSchema}).parse(d)).handler(async({context,data})=>{
  const {data:id,error}=await context.supabase.rpc('invite_shop_team',{_shop:data.shopId,_email:data.email,_role:data.role});
  if(error)throw new Error(error.message==='Already a team member'?'Dit e-mailadres is al teamlid':error.message==='Already primary owner'?'Dit is de hoofdeigenaar':'Uitnodigen mislukt of geen toegang');
  return {id};
});
export const changeTeam=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({memberId:z.string().uuid(),role:teamRoleSchema.nullable()}).parse(d)).handler(async({context,data})=>{
  const {error}=await context.supabase.rpc('change_shop_team',{_member:data.memberId,...(data.role?{_role:data.role}:{})});
  if(error)throw new Error('Toegang wijzigen mislukt');
  return {ok:true};
});
export const acceptTeam=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({inviteId:z.string().uuid()}).parse(d)).handler(async({context,data})=>{
  const {data:shopId,error}=await context.supabase.rpc('accept_shop_team',{_invite:data.inviteId});
  if(error||!shopId)throw new Error('Uitnodiging verlopen, al gebruikt of voor een ander e-mailadres');
  return {shopId};
});