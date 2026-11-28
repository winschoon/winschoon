CREATE TABLE public.shop_push_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
 user_id uuid NOT NULL,
 endpoint text NOT NULL CHECK (length(endpoint) <= 2000),
 p256dh text NOT NULL CHECK (length(p256dh) <= 200),
 auth text NOT NULL CHECK (length(auth) <= 100),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (shop_id, user_id, endpoint)
);
GRANT SELECT, INSERT, DELETE ON public.shop_push_subscriptions TO authenticated;
GRANT ALL ON public.shop_push_subscriptions TO service_role;
ALTER TABLE public.shop_push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read own subscriptions" ON public.shop_push_subscriptions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Customers opt into shop offers" ON public.shop_push_subscriptions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.shops WHERE shops.id = shop_id) AND (SELECT count(*) FROM public.shop_push_subscriptions s WHERE s.user_id = auth.uid()) < 50);
CREATE POLICY "Customers unsubscribe" ON public.shop_push_subscriptions FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE TABLE public.shop_push_runs (
 shop_id uuid PRIMARY KEY REFERENCES public.shops(id) ON DELETE CASCADE,
 last_sent_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.shop_push_runs TO service_role;
ALTER TABLE public.shop_push_runs ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_shop_push(_shop uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE claimed uuid;
BEGIN
 INSERT INTO public.shop_push_runs(shop_id,last_sent_at) VALUES(_shop,now())
 ON CONFLICT(shop_id) DO UPDATE SET last_sent_at=now() WHERE shop_push_runs.last_sent_at < now() - interval '1 day'
 RETURNING shop_id INTO claimed;
 RETURN claimed IS NOT NULL;
END; $$;
REVOKE ALL ON FUNCTION public.claim_shop_push(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_shop_push(uuid) TO service_role;