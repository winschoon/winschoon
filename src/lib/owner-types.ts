import type { Database } from '@/integrations/supabase/types';
export type ShopRow = Database['public']['Tables']['shops']['Row'];
export type ProductRow = Database['public']['Tables']['products']['Row'];
export type OrderRow = Database['public']['Tables']['orders']['Row'];
export type PageRow = Database['public']['Tables']['pages']['Row'];
export type LinkRow = Database['public']['Tables']['short_links']['Row'];
