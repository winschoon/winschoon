CREATE OR REPLACE FUNCTION public.autopilot_enable_digital_app() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 INSERT INTO public.shop_apps(shop_id,app_key,enabled,settings) SELECT NEW.shop_id,key,true,'{}'::jsonb FROM public.apps WHERE key='ai_maker' ON CONFLICT(shop_id,app_key) DO NOTHING;
 RETURN NEW;
END; $$;
CREATE FUNCTION public.autopilot_attach_completed_batch() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE niche text; BEGIN
 IF NEW.status='completed' AND OLD.status IS DISTINCT FROM 'completed' AND NEW.shop_id IS NOT NULL THEN
  SELECT COALESCE(shops.niche,'Woonaccessoires') INTO niche FROM public.shops WHERE id=NEW.shop_id;
  INSERT INTO public.shop_autopilot_settings(shop_id,niches) VALUES(NEW.shop_id,ARRAY[left(niche,80)]) ON CONFLICT(shop_id) DO NOTHING;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER autopilot_on_completed_batch AFTER UPDATE OF status ON public.shop_batch_items FOR EACH ROW EXECUTE FUNCTION public.autopilot_attach_completed_batch();
CREATE FUNCTION public.legacy_daily_social_shops() RETURNS TABLE(shop_id uuid,settings jsonb) LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 SELECT a.shop_id,a.settings FROM public.shop_apps a WHERE a.app_key='social' AND a.enabled AND NOT EXISTS(SELECT 1 FROM public.shop_autopilot_settings s WHERE s.shop_id=a.shop_id) ORDER BY a.shop_id LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.legacy_daily_social_shops() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.legacy_daily_social_shops() TO service_role;