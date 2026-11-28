ALTER TABLE public.shop_autopilot_runtime ADD COLUMN scan_cursor integer NOT NULL DEFAULT 0;
CREATE FUNCTION public.autopilot_enable_digital_app() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 INSERT INTO public.shop_apps(shop_id,app_key,enabled,settings) SELECT NEW.shop_id,key,true,'{}'::jsonb FROM public.apps WHERE key='digital' ON CONFLICT(shop_id,app_key) DO NOTHING;
 RETURN NEW;
END; $$;
CREATE TRIGGER autopilot_digital_app AFTER INSERT ON public.shop_autopilot_settings FOR EACH ROW EXECUTE FUNCTION public.autopilot_enable_digital_app();