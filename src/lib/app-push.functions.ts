import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { shopAccess } from './shop-access';
import { safePushEndpoint } from './pwa';

export const getPushKey = createServerFn({ method: 'GET' }).handler(async () => {
  const seed = process.env['WEB_PUSH_SIGNING_SEED'];
  if (!seed) return null;
  const { pushKeys } = await import('./app-push.server');
  return (await pushKeys(seed)).publicKey;
});
const shopInput = z.object({ shopId: z.string().uuid() });
export const canSendShopOffer = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(d => shopInput.parse(d)).handler(async ({ context, data }) => {
    try { await shopAccess(context.supabase, data.shopId, 'owner'); return true; } catch { return false; }
  });
export const myShopPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => shopInput.parse(d)).handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase.from('shop_push_subscriptions').select('endpoint').eq('shop_id', data.shopId).eq('user_id', context.userId);
    if (error) throw new Error('Meldingen konden niet laden.');
    return rows ?? [];
  });
export const saveShopPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => shopInput.extend({ endpoint: z.string().max(2000).refine(safePushEndpoint), p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/), auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: { user } } = await context.supabase.auth.getUser();
    if (!user?.email_confirmed_at) throw new Error('Bevestig eerst je e-mailadres.');
    const { data: existing } = await context.supabase.from('shop_push_subscriptions').select('id').eq('shop_id', data.shopId).eq('user_id', context.userId).eq('endpoint', data.endpoint).maybeSingle();
    if (existing) return { ok: true };
    const { error } = await context.supabase.from('shop_push_subscriptions').insert({ shop_id: data.shopId, user_id: context.userId, endpoint: data.endpoint, p256dh: data.p256dh, auth: data.auth });
    if (error) throw new Error('Meldingen inschakelen mislukt.');
    return { ok: true };
  });
export const removeShopPush = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => shopInput.extend({ endpoint: z.string().max(2000) }).parse(d)).handler(async ({ context, data }) => {
    const { error } = await context.supabase.from('shop_push_subscriptions').delete().eq('shop_id', data.shopId).eq('user_id', context.userId).eq('endpoint', data.endpoint);
    if (error) throw new Error('Uitschrijven mislukt.');
    return { ok: true };
  });
export const sendShopOffer = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(d => shopInput.extend({ body: z.string().trim().min(1).max(180) }).parse(d)).handler(async ({ context, data }) => {
    await shopAccess(context.supabase, data.shopId, 'owner');
    const { data: { user } } = await context.supabase.auth.getUser();
    if (!user?.email_confirmed_at) throw new Error('Bevestig eerst je e-mailadres.');
    const seed = process.env['WEB_PUSH_SIGNING_SEED'];
    if (!seed) throw new Error('Meldingen zijn nog niet beschikbaar.');
    const { data: shop } = await context.supabase.from('shops').select('name,slug').eq('id', data.shopId).single();
    if (!shop) throw new Error('Winkel niet gevonden.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: claimed, error: claimError } = await supabaseAdmin.rpc('claim_shop_push', { _shop: data.shopId });
    if (claimError || !claimed) throw new Error('Er kan maximaal één aanbieding per 24 uur worden verzonden.');
    const { data: subscriptions, error } = await supabaseAdmin.from('shop_push_subscriptions').select('id,endpoint,p256dh,auth').eq('shop_id', data.shopId).limit(100);
    if (error) throw new Error('Meldingen konden niet laden.');
    const { deliverOffer } = await import('./app-push.server');
    let delivered = 0; let failed = 0;
    const rows = subscriptions ?? [];
    for (let i = 0; i < rows.length; i += 4) {
      await Promise.all(rows.slice(i, i + 4).map(async row => {
        try {
          const result = await deliverOffer(seed, row, { title: shop.name, body: data.body, shop: shop.slug, url: `/s/${shop.slug}`, icon: `/s/${shop.slug}/app-icon.png` });
          if (result.ok) delivered++; else failed++;
          if (result.expired) await supabaseAdmin.from('shop_push_subscriptions').delete().eq('id', row.id);
        } catch { failed++; }
      }));
    }
    return { delivered, failed, limitedTo: 100 };
  });