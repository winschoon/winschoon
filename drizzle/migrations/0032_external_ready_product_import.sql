CREATE TABLE public.import_tokens (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
 label text NOT NULL DEFAULT '',
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.import_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.import_tokens TO service_role;
ALTER TABLE public.import_tokens ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.import_product_daily (
 shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
 import_day date NOT NULL,
 imports integer NOT NULL DEFAULT 0,
 PRIMARY KEY (shop_id, import_day)
);
REVOKE ALL ON public.import_product_daily FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.import_product_daily TO service_role;
ALTER TABLE public.import_product_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ADD COLUMN extra_image_urls text[] NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX products_shop_cj_variant_unique ON public.products(shop_id, cj_variant_id) WHERE cj_variant_id IS NOT NULL;
CREATE FUNCTION public.import_ready_product(_token_hash text, _product jsonb, _daily_limit integer DEFAULT 20)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE s public.shops; p public.products; d date := (now() AT TIME ZONE 'Europe/Amsterdam')::date; n integer; new_id uuid := gen_random_uuid();
BEGIN
 IF _daily_limit <> 20 THEN RAISE EXCEPTION 'Invalid import limit'; END IF;
 PERFORM id FROM public.import_tokens WHERE token_hash = _token_hash AND active FOR SHARE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','Unauthorized','status',401); END IF;
 SELECT * INTO s FROM public.shops WHERE slug = _product->>'shop_slug' FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','Shop not found','status',404); END IF;
 INSERT INTO public.import_product_daily(shop_id,import_day) VALUES(s.id,d) ON CONFLICT DO NOTHING;
 SELECT imports INTO n FROM public.import_product_daily WHERE shop_id=s.id AND import_day=d FOR UPDATE;
 IF n >= 20 THEN RETURN jsonb_build_object('ok',false,'error','Daily import limit reached (20)','status',429); END IF;
 INSERT INTO public.products AS existing (id,shop_id,slug,name,description,price_cents,image_url,extra_image_urls,category,delivery_days,cj_product_id,cj_variant_id,cj_cost_cents,cj_shipping_cents,google_product_category,seo_title,seo_description,image_alt,supplier,active,is_digital,cj_verified_at,quality_checked_at,quality_reason)
 VALUES(new_id,s.id,coalesce(nullif(left(trim(both '-' from regexp_replace(lower(_product->>'name'),'[^a-z0-9]+','-','g')),70),''),'cj-product')||'-'||new_id::text,_product->>'name',_product->>'description',(_product->>'price_cents')::integer,_product->>'image_url',ARRAY(SELECT jsonb_array_elements_text(coalesce(_product->'extra_image_urls','[]'::jsonb))),_product->>'category',(_product->>'delivery_days')::integer,_product->>'cj_product_id',_product->>'cj_variant_id',(_product->>'cj_cost_cents')::integer,(_product->>'cj_shipping_cents')::integer,_product->>'google_product_category',_product->>'seo_title',_product->>'seo_description',_product->>'image_alt','CJ Dropshipping',true,false,now(),now(),NULL)
 ON CONFLICT (shop_id,cj_variant_id) WHERE cj_variant_id IS NOT NULL DO UPDATE SET
 name=excluded.name,description=excluded.description,price_cents=excluded.price_cents,image_url=excluded.image_url,extra_image_urls=excluded.extra_image_urls,category=excluded.category,delivery_days=excluded.delivery_days,cj_product_id=excluded.cj_product_id,cj_cost_cents=excluded.cj_cost_cents,cj_shipping_cents=excluded.cj_shipping_cents,google_product_category=coalesce(excluded.google_product_category,existing.google_product_category),seo_title=excluded.seo_title,seo_description=excluded.seo_description,image_alt=excluded.image_alt,supplier=excluded.supplier,active=true,is_digital=false,cj_verified_at=now(),quality_checked_at=now(),quality_reason=NULL
 RETURNING * INTO p;
 UPDATE public.import_product_daily SET imports=imports+1 WHERE shop_id=s.id AND import_day=d;
 RETURN jsonb_build_object('ok',true,'product_id',p.id,'url','/s/'||s.slug||'/p/'||p.slug);
END $$;
REVOKE ALL ON FUNCTION public.import_ready_product(text,jsonb,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.import_ready_product(text,jsonb,integer) TO service_role;