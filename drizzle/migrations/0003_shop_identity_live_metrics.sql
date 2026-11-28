ALTER TABLE public.shops ADD COLUMN requested_domain text, ADD COLUMN verified_domain text UNIQUE, ADD COLUMN google_verification text, ADD COLUMN title_template text NOT NULL DEFAULT '{page} | {shop}';
CREATE OR REPLACE FUNCTION public.protect_verified_domain() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW.verified_domain IS DISTINCT FROM OLD.verified_domain AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Only admin may activate a domain'; END IF; RETURN NEW; END $$;
CREATE TRIGGER shops_domain_admin BEFORE UPDATE ON public.shops FOR EACH ROW EXECUTE FUNCTION public.protect_verified_domain();
CREATE TABLE public.shop_activity (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE, visitor_id uuid NOT NULL, path text NOT NULL, kind text NOT NULL CHECK(kind IN ('view','heartbeat','cart','error')), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.shop_activity TO authenticated; GRANT ALL ON public.shop_activity TO service_role;
ALTER TABLE public.shop_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads activity" ON public.shop_activity FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE INDEX activity_shop_day_idx ON public.shop_activity(shop_id,created_at DESC); CREATE INDEX activity_visitor_idx ON public.shop_activity(visitor_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.record_shop_activity(_shop uuid,_visitor uuid,_path text,_kind text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF _kind NOT IN ('view','heartbeat','cart','error') OR char_length(_path)>250 OR _path NOT LIKE '/%' OR NOT EXISTS(SELECT 1 FROM public.shops WHERE id=_shop AND published) THEN RETURN; END IF;
IF EXISTS(SELECT 1 FROM public.shop_activity WHERE shop_id=_shop AND visitor_id=_visitor AND kind=_kind AND created_at>now()-interval '10 seconds') THEN RETURN; END IF;
INSERT INTO public.shop_activity(shop_id,visitor_id,path,kind) VALUES(_shop,_visitor,split_part(_path,'?',1),_kind);
END $$;
REVOKE ALL ON FUNCTION public.record_shop_activity(uuid,uuid,text,text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.record_shop_activity(uuid,uuid,text,text) TO anon,authenticated;
CREATE OR REPLACE FUNCTION public.live_shop_metrics() RETURNS TABLE(shop_id uuid,slug text,name text,visitors_now bigint,visitors_today bigint,views_today bigint,carts_today bigint,orders_today bigint,revenue_today bigint,current_pages jsonb,broken_pages jsonb) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE start_day timestamptz := date_trunc('day',now() AT TIME ZONE 'Europe/Amsterdam') AT TIME ZONE 'Europe/Amsterdam'; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
RETURN QUERY SELECT s.id,s.slug,s.name,
(SELECT count(DISTINCT a.visitor_id) FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind IN ('view','heartbeat') AND a.created_at>now()-interval '90 seconds'),
(SELECT count(DISTINCT a.visitor_id) FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind IN ('view','heartbeat') AND a.created_at>=start_day),
(SELECT count(*) FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind='view' AND a.created_at>=start_day),
(SELECT count(*) FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind='cart' AND a.created_at>=start_day),
(SELECT count(*) FROM public.orders o WHERE o.shop_id=s.id AND o.created_at>=start_day AND o.status<>'geannuleerd'),
(SELECT COALESCE(sum(o.total_cents),0)::bigint FROM public.orders o WHERE o.shop_id=s.id AND o.created_at>=start_day AND o.status IN ('betaald','verzonden')),
COALESCE((SELECT jsonb_agg(v.path) FROM (SELECT DISTINCT ON(a.visitor_id) a.path FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind IN ('view','heartbeat') AND a.created_at>now()-interval '90 seconds' ORDER BY a.visitor_id,a.created_at DESC) v),'[]'::jsonb),
COALESCE((SELECT jsonb_agg(v.path) FROM (SELECT DISTINCT a.path FROM public.shop_activity a WHERE a.shop_id=s.id AND a.kind='error' AND a.created_at>=start_day) v),'[]'::jsonb)
FROM public.shops s ORDER BY s.is_demo DESC,s.name; END $$;
REVOKE ALL ON FUNCTION public.live_shop_metrics() FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.live_shop_metrics() TO authenticated;
CREATE OR REPLACE FUNCTION public.notify_live_monitor() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM realtime.send('{}'::jsonb,'changed','winschoon:admin:live',true); RETURN NULL; END $$;
CREATE TRIGGER activity_live_broadcast AFTER INSERT ON public.shop_activity FOR EACH STATEMENT EXECUTE FUNCTION public.notify_live_monitor();
CREATE TRIGGER orders_live_broadcast AFTER INSERT OR UPDATE ON public.orders FOR EACH STATEMENT EXECUTE FUNCTION public.notify_live_monitor();
CREATE POLICY "Platform owner receives live notifications" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic()='winschoon:admin:live' AND public.has_role(auth.uid(),'admin'));