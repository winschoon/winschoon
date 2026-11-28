CREATE TABLE public.apps (key text PRIMARY KEY, name text NOT NULL, category text NOT NULL, description text NOT NULL, needs_setup boolean NOT NULL DEFAULT false, sort int NOT NULL DEFAULT 0);
GRANT SELECT ON public.apps TO anon, authenticated; GRANT ALL ON public.apps TO service_role;
ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Apps catalogue readable" ON public.apps FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.apps(key,name,category,description,needs_setup,sort) VALUES
('ai_maker','AI-productmaker','AI','Maak planners, werkboeken en tools met AI.',false,1),
('social','Social auto-poster','Marketing','Dagelijkse posts en video’s met AI-tekst.',false,2),
('reviews','Reviews','Groei','Laat klanten je producten beoordelen.',false,3),
('newsletter','Nieuwsbrief','Groei','Inschrijfblok met gratis cadeau of gratis lezen.',false,4),
('discounts','Kortingscodes','Groei','Procentuele kortingscodes bij het bestellen.',false,5),
('referral','Doorverwijzen','Groei','Elke klant krijgt een eigen deellink.',false,6),
('affiliate','Affiliate-producten','Verkoop','Partnerproducten met advertentielabel.',false,7),
('shortlinks','NFC / QR','Verkoop','Korte links voor NFC-tags en QR-codes.',false,8),
('livechat','Live hulp','Service','Zwevende hulpknop in je winkel.',false,9),
('analytics','Google Analytics & Search Console','Inzicht','Meet bezoekers en verifieer je winkel.',false,10),
('mollie','Mollie betalingen','Betalen','iDEAL en kaartbetalingen.',true,11),
('stripe','Stripe betalingen','Betalen','Kaart- en wallet-betalingen.',true,12),
('cj','CJ Dropshipping','Leveranciers','Producten importeren.',true,13),
('aliexpress','AliExpress','Leveranciers','Producten importeren.',true,14),
('spocket','Spocket','Leveranciers','Producten importeren.',true,15),
('bigbuy','BigBuy','Leveranciers','Producten importeren.',true,16),
('printful','Printful','Leveranciers','Print-on-demand.',true,17),
('printify','Printify','Leveranciers','Print-on-demand.',true,18);

CREATE TABLE public.shop_apps (shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, app_key text NOT NULL REFERENCES public.apps(key), enabled boolean NOT NULL DEFAULT false, settings jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (shop_id, app_key));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_apps TO authenticated; GRANT SELECT ON public.shop_apps TO anon; GRANT ALL ON public.shop_apps TO service_role;
ALTER TABLE public.shop_apps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages apps" ON public.shop_apps FOR ALL TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Public sees enabled apps" ON public.shop_apps FOR SELECT TO anon, authenticated USING (enabled AND public.is_shop_public(shop_id) AND app_key IN ('reviews','newsletter','discounts','referral','livechat','analytics'));

CREATE TABLE public.discount_codes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, code text NOT NULL CHECK (code ~ '^[A-Z0-9_-]{3,32}$'), percent int NOT NULL CHECK (percent BETWEEN 1 AND 90), active boolean NOT NULL DEFAULT true, uses int NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (shop_id, code));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated; GRANT ALL ON public.discount_codes TO service_role;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages discounts" ON public.discount_codes FOR ALL TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));

CREATE TABLE public.newsletter_subscribers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, email text NOT NULL CHECK (char_length(email) <= 200 AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (shop_id, email));
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated; GRANT SELECT, DELETE ON public.newsletter_subscribers TO authenticated; GRANT ALL ON public.newsletter_subscribers TO service_role;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone subscribes" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated WITH CHECK (public.is_shop_public(shop_id));
CREATE POLICY "Owner reads subscribers" ON public.newsletter_subscribers FOR SELECT TO authenticated USING (public.is_shop_owner(shop_id));
CREATE POLICY "Owner removes subscribers" ON public.newsletter_subscribers FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));

CREATE TABLE public.reviews (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE, name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80), rating int NOT NULL CHECK (rating BETWEEN 1 AND 5), body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000), approved boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.reviews TO anon; GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated; GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone submits review" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (approved = false AND public.is_shop_public(shop_id) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.shop_id = reviews.shop_id));
CREATE POLICY "Approved reviews public" ON public.reviews FOR SELECT TO anon, authenticated USING ((approved AND public.is_shop_public(shop_id)) OR public.is_shop_owner(shop_id));
CREATE POLICY "Owner moderates reviews" ON public.reviews FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner deletes reviews" ON public.reviews FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));

CREATE TABLE public.social_posts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, product_id uuid REFERENCES public.products(id) ON DELETE SET NULL, caption text NOT NULL DEFAULT '', hashtags text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'concept' CHECK (status IN ('concept','goedgekeurd','gepubliceerd')), track_code text NOT NULL UNIQUE DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,8), post_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Europe/Amsterdam')::date), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_posts TO authenticated; GRANT ALL ON public.social_posts TO service_role;
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages posts" ON public.social_posts FOR ALL TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));

CREATE TABLE public.referral_codes (code text PRIMARY KEY DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,10), shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.referral_codes TO authenticated; GRANT ALL ON public.referral_codes TO service_role;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads referrals" ON public.referral_codes FOR SELECT TO authenticated USING (public.is_shop_owner(shop_id));

ALTER TABLE public.orders ADD COLUMN discount_code text, ADD COLUMN discount_cents int NOT NULL DEFAULT 0, ADD COLUMN ref_code text, ADD COLUMN post_code text;

CREATE OR REPLACE FUNCTION public.compute_order_total() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE clean jsonb := '[]'::jsonb; total integer := 0; it jsonb; p record; q integer; pct int;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.items := OLD.items; NEW.total_cents := OLD.total_cents; NEW.shop_id := OLD.shop_id; NEW.discount_code := OLD.discount_code; NEW.discount_cents := OLD.discount_cents; NEW.ref_code := OLD.ref_code; NEW.post_code := OLD.post_code;
    RETURN NEW;
  END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(COALESCE(NEW.items, '[]'::jsonb)) LOOP
    q := GREATEST(1, LEAST(99, COALESCE((it->>'qty')::int, 1)));
    SELECT id, name, price_cents INTO p FROM public.products WHERE id = (it->>'product_id')::uuid AND shop_id = NEW.shop_id AND active AND NOT is_affiliate;
    IF FOUND THEN clean := clean || jsonb_build_object('product_id', p.id, 'name', p.name, 'qty', q, 'price_cents', p.price_cents); total := total + p.price_cents * q; END IF;
  END LOOP;
  IF jsonb_array_length(clean) = 0 THEN RAISE EXCEPTION 'Order has no valid products'; END IF;
  NEW.discount_cents := 0;
  IF NEW.discount_code IS NOT NULL THEN
    SELECT d.percent INTO pct FROM public.discount_codes d JOIN public.shop_apps a ON a.shop_id = d.shop_id AND a.app_key = 'discounts' AND a.enabled
      WHERE d.shop_id = NEW.shop_id AND d.code = upper(NEW.discount_code) AND d.active;
    IF pct IS NULL THEN NEW.discount_code := NULL; ELSE
      NEW.discount_code := upper(NEW.discount_code); NEW.discount_cents := (total * pct) / 100;
      UPDATE public.discount_codes SET uses = uses + 1 WHERE shop_id = NEW.shop_id AND code = NEW.discount_code;
    END IF;
  END IF;
  IF NEW.ref_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.referral_codes r WHERE r.code = NEW.ref_code AND r.shop_id = NEW.shop_id) THEN NEW.ref_code := NULL; END IF;
  IF NEW.post_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.social_posts s WHERE s.track_code = NEW.post_code AND s.shop_id = NEW.shop_id) THEN NEW.post_code := NULL; END IF;
  NEW.items := clean; NEW.total_cents := total - NEW.discount_cents;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.create_referral_code() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN INSERT INTO public.referral_codes(shop_id, order_id) VALUES (NEW.shop_id, NEW.id); RETURN NEW; END $$;
CREATE TRIGGER orders_referral_code AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.create_referral_code();

CREATE OR REPLACE FUNCTION public.check_discount(_shop uuid, _code text) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.percent FROM public.discount_codes d JOIN public.shop_apps a ON a.shop_id = d.shop_id AND a.app_key = 'discounts' AND a.enabled
  WHERE d.shop_id = _shop AND d.code = upper(_code) AND d.active AND public.is_shop_public(_shop)
$$;
GRANT EXECUTE ON FUNCTION public.check_discount(uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.shop_results(_shop uuid, _days int DEFAULT 30) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE since timestamptz := now() - make_interval(days => LEAST(GREATEST(_days,1),365)); r jsonb;
BEGIN
  IF NOT (public.is_shop_owner(_shop) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT jsonb_build_object(
    'visitors', (SELECT count(DISTINCT visitor_id) FROM shop_activity WHERE shop_id=_shop AND kind IN ('view','heartbeat') AND created_at>=since),
    'views', (SELECT count(*) FROM shop_activity WHERE shop_id=_shop AND kind='view' AND created_at>=since),
    'carts', (SELECT count(*) FROM shop_activity WHERE shop_id=_shop AND kind='cart' AND created_at>=since),
    'orders', (SELECT count(*) FROM orders WHERE shop_id=_shop AND created_at>=since AND status<>'geannuleerd'),
    'revenue_cents', (SELECT COALESCE(sum(total_cents),0) FROM orders WHERE shop_id=_shop AND created_at>=since AND status IN ('betaald','verzonden')),
    'subscribers', (SELECT count(*) FROM newsletter_subscribers WHERE shop_id=_shop),
    'referred_orders', (SELECT count(*) FROM orders WHERE shop_id=_shop AND created_at>=since AND ref_code IS NOT NULL),
    'best_products', COALESCE((SELECT jsonb_agg(x) FROM (SELECT i->>'name' AS name, sum((i->>'qty')::int) AS qty FROM orders o, jsonb_array_elements(o.items) i WHERE o.shop_id=_shop AND o.created_at>=since AND o.status<>'geannuleerd' GROUP BY 1 ORDER BY 2 DESC LIMIT 5) x),'[]'::jsonb),
    'posts', COALESCE((SELECT jsonb_agg(x) FROM (SELECT p.track_code, p.caption, p.post_date, count(o.id) AS orders, COALESCE(sum(o.total_cents) FILTER (WHERE o.status IN ('betaald','verzonden')),0) AS revenue_cents FROM social_posts p LEFT JOIN orders o ON o.post_code=p.track_code AND o.shop_id=_shop AND o.status<>'geannuleerd' WHERE p.shop_id=_shop GROUP BY 1,2,3 ORDER BY 4 DESC, 3 DESC LIMIT 10) x),'[]'::jsonb)
  ) INTO r;
  RETURN r;
END $$;
GRANT EXECUTE ON FUNCTION public.shop_results(uuid, int) TO authenticated;