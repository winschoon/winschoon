import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isPlatformOwner } from './quality';
import { SITE_URL } from './shop-identity';

type OrderItem = { product_id?: unknown; qty?: unknown };

/** Platform-owner only: recent server-verified paid/shipped orders, ready for a hand-sent review request. Read-only; nothing is sent. */
export const getReviewRequests = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [{ data: admin }, { data: { user } }] = await Promise.all([context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' }), context.supabase.auth.getUser()]);
  if (!isPlatformOwner(user?.email, admin === true, !!user?.email_confirmed_at)) throw new Error('Geen toegang.');
  const { supabaseAdmin: sb } = await import('@/integrations/supabase/client.server');
  const since = new Date(Date.now() - 90 * 86400000).toISOString();
  const { data: orders, error } = await sb.from('orders').select('id,shop_id,customer_name,customer_email,created_at,status,items')
    .in('status', ['betaald', 'verzonden']).not('payment_verified_at', 'is', null).gte('created_at', since)
    .order('created_at', { ascending: false }).limit(200);
  if (error) throw new Error('Bestellingen konden niet laden.');
  const rows = orders ?? [];
  const shopIds = [...new Set(rows.map(o => o.shop_id))];
  const productIds = [...new Set(rows.flatMap(o => (Array.isArray(o.items) ? (o.items as OrderItem[]) : []).map(i => i?.product_id).filter((v): v is string => typeof v === 'string')))];
  const [shops, products, apps, reviews] = await Promise.all([
    shopIds.length ? sb.from('shops').select('id,name,slug').in('id', shopIds) : Promise.resolve({ data: [] as { id: string; name: string; slug: string }[] }),
    productIds.length ? sb.from('products').select('id,name,slug').in('id', productIds) : Promise.resolve({ data: [] as { id: string; name: string; slug: string }[] }),
    shopIds.length ? sb.from('shop_apps').select('shop_id,enabled').eq('app_key', 'reviews').in('shop_id', shopIds) : Promise.resolve({ data: [] as { shop_id: string; enabled: boolean }[] }),
    productIds.length ? sb.from('reviews').select('product_id').in('product_id', productIds).limit(1000) : Promise.resolve({ data: [] as { product_id: string }[] }),
  ]);
  const shopById = new Map((shops.data ?? []).map(s => [s.id, s]));
  const productById = new Map((products.data ?? []).map(p => [p.id, p]));
  const reviewsOn = new Set((apps.data ?? []).filter(a => a.enabled).map(a => a.shop_id));
  const reviewCount = new Map<string, number>();
  for (const r of reviews.data ?? []) reviewCount.set(r.product_id, (reviewCount.get(r.product_id) ?? 0) + 1);
  return rows.flatMap(o => {
    const shop = shopById.get(o.shop_id);
    if (!shop || shop.slug === 'pootzijde') return [];
    const items = (Array.isArray(o.items) ? (o.items as OrderItem[]) : []).flatMap(i => {
      const p = typeof i?.product_id === 'string' ? productById.get(i.product_id) : undefined;
      return p ? [{ name: p.name, url: `${SITE_URL}/s/${shop.slug}/p/${p.slug}`, reviews: reviewCount.get(p.id) ?? 0 }] : [];
    });
    return [{ id: o.id, shop: shop.name, shopSlug: shop.slug, reviewsOn: reviewsOn.has(o.shop_id), name: o.customer_name, email: o.customer_email, createdAt: o.created_at, status: o.status, items }];
  });
});
