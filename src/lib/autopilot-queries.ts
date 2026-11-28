import { queryOptions } from '@tanstack/react-query';
import { getAutopilotAdmin, getMyAutopilot } from './autopilot.functions';
export const myAutopilotQuery = queryOptions({ queryKey: ['my-autopilot'], queryFn: () => getMyAutopilot() });
export const autopilotAdminQuery = queryOptions({ queryKey: ['autopilot-admin'], queryFn: () => getAutopilotAdmin() });