import {queryOptions} from '@tanstack/react-query';
import {getCjShop,getCjAdmin} from './cj.functions';
export const cjShopQuery=(shopId:string)=>queryOptions({queryKey:['cj',shopId],queryFn:()=>getCjShop({data:{shopId}})});
export const cjAdminQuery=queryOptions({queryKey:['cj-admin'],queryFn:()=>getCjAdmin()});