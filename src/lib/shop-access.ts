import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export const teamRoleSchema = z.enum(['owner','manager','editor','viewer']);
export type TeamRole = z.infer<typeof teamRoleSchema>;
export function roleAllows(role: TeamRole | null, action: 'read'|'edit'|'owner'): boolean {
  return action==='read' ? role!==null : action==='edit' ? role==='owner'||role==='manager'||role==='editor' : role==='owner';
}
export async function shopAccess(sb: SupabaseClient<Database>, id: string, action: 'read'|'edit'|'owner' = 'read') {
  const { data, error } = await sb.rpc('shop_access_role',{_shop:id});
  const parsed=teamRoleSchema.safeParse(data);
  const role=parsed.success?parsed.data:null;
  if(error||!roleAllows(role,action)||!role)throw new Error('Geen toegang tot deze winkel');
  return role;
}