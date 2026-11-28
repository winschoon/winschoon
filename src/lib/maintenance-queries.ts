import {queryOptions} from '@tanstack/react-query';
import {maintenanceAdmin} from './maintenance.functions';
export const maintenanceAdminQuery=queryOptions({queryKey:['maintenance-admin'],queryFn:()=>maintenanceAdmin()});
