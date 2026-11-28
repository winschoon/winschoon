CREATE FUNCTION public.autopilot_stop_on_transfer() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
  UPDATE public.shop_autopilot_settings SET enabled=false,social_enabled=false,revision=revision+1 WHERE shop_id=NEW.id;
  UPDATE public.shop_autopilot_jobs SET status='cancelled',reason='Eigendom overgedragen; oude automatisering gestopt.' WHERE shop_id=NEW.id AND status IN ('queued','assembling','paused');
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER autopilot_transfer_guard AFTER UPDATE OF owner_id ON public.shops FOR EACH ROW EXECUTE FUNCTION public.autopilot_stop_on_transfer();