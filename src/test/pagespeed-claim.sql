-- Transactional regression: roll back all changes, including the private lease.
BEGIN;
DO $$
DECLARE first_shop uuid; second_shop uuid;
BEGIN
  SELECT id INTO first_shop FROM public.shops ORDER BY id LIMIT 1;
  SELECT id INTO second_shop FROM public.shops WHERE id <> first_shop ORDER BY id LIMIT 1;
  IF first_shop IS NULL OR second_shop IS NULL THEN RAISE EXCEPTION 'Two existing shops required'; END IF;
  UPDATE public.pagespeed_lease SET until_at='-infinity',shop_id=NULL;
  INSERT INTO public.shop_pagespeed(shop_id,attempted_at) VALUES(first_shop,now()-interval '25 hours'),(second_shop,now()-interval '25 hours') ON CONFLICT(shop_id) DO UPDATE SET attempted_at=excluded.attempted_at;
  IF NOT public.claim_homepage_pagespeed(first_shop) THEN RAISE EXCEPTION 'First eligible shop must claim'; END IF;
  IF public.claim_homepage_pagespeed(second_shop) THEN RAISE EXCEPTION 'Concurrent shops must be refused'; END IF;
  UPDATE public.pagespeed_lease SET until_at='-infinity',shop_id=NULL;
  UPDATE public.shop_pagespeed SET attempted_at=now()-interval '23 hours 59 minutes' WHERE shop_id=first_shop;
  IF public.claim_homepage_pagespeed(first_shop) THEN RAISE EXCEPTION 'Must wait at least 24 hours'; END IF;
  UPDATE public.shop_pagespeed SET attempted_at=now()-interval '24 hours 1 minute' WHERE shop_id=first_shop;
  IF NOT public.claim_homepage_pagespeed(first_shop) THEN RAISE EXCEPTION 'Eligible after 24 hours'; END IF;
END $$;
ROLLBACK;