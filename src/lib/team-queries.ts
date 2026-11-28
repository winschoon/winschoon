import { queryOptions } from '@tanstack/react-query';
import { getTeam } from './team.functions';
export const teamQuery=(shopId:string)=>queryOptions({queryKey:['shop-team',shopId],queryFn:()=>getTeam({data:{shopId}})});