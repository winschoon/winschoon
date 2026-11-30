CREATE TABLE public.shop_pagespeed (shop_id uuid PRIMARY KEY REFERENCES public.shops(id) ON DELETE CASCADE, attempted_at timestamptz, scored_at timestamptz, performance integer CHECK(performance BETWEEN 0 AND 100), seo integer CHECK(seo BETWEEN 0 AND 100), accessibility integer CHECK(accessibility BETWEEN 0 AND 100), last_error text);
GRANT SELECT ON public.shop_pagespeed TO authenticated; GRANT ALL ON public.shop_pagespeed TO service_role;
ALTER TABLE public.shop_pagespeed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read homepage scores" ON public.shop_pagespeed FOR SELECT TO authenticated USING(public.is_shop_owner(shop_id) OR (public.has_role(auth.uid(),'admin') AND lower(auth.jwt()->>'email')='shop@winschoon.com'));
INSERT INTO public.shop_pagespeed(shop_id,scored_at,performance,seo,accessibility) SELECT DISTINCT ON(shop_id) shop_id,finished_at,performance,seo,accessibility FROM public.shop_quality_checks WHERE performance IS NOT NULL AND seo IS NOT NULL AND accessibility IS NOT NULL ORDER BY shop_id,finished_at DESC;
CREATE TABLE public.pagespeed_lease (singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), shop_id uuid, until_at timestamptz NOT NULL DEFAULT '-infinity');
GRANT ALL ON public.pagespeed_lease TO service_role;
ALTER TABLE public.pagespeed_lease ENABLE ROW LEVEL SECURITY;
INSERT INTO public.pagespeed_lease(singleton) VALUES(true);
CREATE FUNCTION public.claim_homepage_pagespeed(_shop uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
PERFORM 1 FROM public.pagespeed_lease WHERE singleton FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.pagespeed_lease WHERE until_at>now()) THEN RETURN false; END IF;
INSERT INTO public.shop_pagespeed(shop_id) VALUES(_shop) ON CONFLICT DO NOTHING;
IF EXISTS(SELECT 1 FROM public.shop_pagespeed WHERE shop_id=_shop AND attempted_at>now()-interval '24 hours') THEN RETURN false; END IF;
UPDATE public.shop_pagespeed SET attempted_at=now() WHERE shop_id=_shop;
UPDATE public.pagespeed_lease SET shop_id=_shop,until_at=now()+interval '2 minutes' WHERE singleton;
RETURN true; END $$;
REVOKE ALL ON FUNCTION public.claim_homepage_pagespeed(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.claim_homepage_pagespeed(uuid) TO service_role;