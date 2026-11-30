ALTER TABLE public.shop_team DROP CONSTRAINT shop_team_role_check;
ALTER TABLE public.shop_team ADD CONSTRAINT shop_team_role_check CHECK (role IN ('owner','manager','editor','viewer'));
ALTER TABLE public.shops ADD COLUMN managed_by text CHECK (managed_by IS NULL OR length(managed_by) <= 80);
CREATE OR REPLACE FUNCTION public.can_edit_shop(_shop uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT coalesce(public.shop_access_role(_shop) IN ('owner','manager','editor'),false) $$;
CREATE OR REPLACE FUNCTION public.change_shop_team(_member uuid, _role text DEFAULT NULL::text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ DECLARE row_value public.shop_team; BEGIN SELECT * INTO row_value FROM public.shop_team WHERE id=_member FOR UPDATE; IF NOT FOUND OR NOT public.is_shop_owner(row_value.shop_id) THEN RAISE EXCEPTION 'Forbidden'; END IF; IF row_value.user_id=auth.uid() THEN RAISE EXCEPTION 'Cannot change your own access'; END IF; IF _role IS NULL THEN DELETE FROM public.shop_team WHERE id=_member; ELSE IF _role NOT IN ('owner','manager','editor','viewer') THEN RAISE EXCEPTION 'Invalid role'; END IF; UPDATE public.shop_team SET role=_role WHERE id=_member; END IF; END $$;
CREATE OR REPLACE FUNCTION public.invite_shop_team(_shop uuid, _email text, _role text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ DECLARE email_value text:=lower(trim(_email)); result uuid; BEGIN IF NOT public.is_shop_owner(_shop) THEN RAISE EXCEPTION 'Forbidden'; END IF; IF _role NOT IN ('owner','manager','editor','viewer') OR length(email_value)>200 OR email_value !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Invalid invitation'; END IF; IF EXISTS(SELECT 1 FROM auth.users u JOIN public.shops s ON s.owner_id=u.id WHERE s.id=_shop AND lower(u.email)=email_value) THEN RAISE EXCEPTION 'Already primary owner'; END IF; IF EXISTS(SELECT 1 FROM public.shop_team WHERE shop_id=_shop AND email=email_value AND accepted_at IS NOT NULL) THEN RAISE EXCEPTION 'Already a team member'; END IF; INSERT INTO public.shop_team(shop_id,email,role,invited_by) VALUES(_shop,email_value,_role,auth.uid()) ON CONFLICT(shop_id,email) DO UPDATE SET role=excluded.role,invited_by=auth.uid(),invited_at=now(),expires_at=now()+interval '7 days' RETURNING id INTO result; RETURN result; END $$;
CREATE OR REPLACE FUNCTION public.guard_legal_pages() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE legal text[] := ARRAY['retourbeleid','algemene-voorwaarden','privacyverklaring']; sid uuid := coalesce(NEW.shop_id, OLD.shop_id);
BEGIN
  IF auth.uid() IS NOT NULL AND coalesce(public.shop_access_role(sid),'') <> 'owner'
     AND ((TG_OP <> 'INSERT' AND OLD.slug = ANY(legal)) OR (TG_OP <> 'DELETE' AND NEW.slug = ANY(legal))) THEN
    RAISE EXCEPTION 'Alleen de eigenaar mag juridische pagina''s wijzigen';
  END IF;
  RETURN coalesce(NEW, OLD);
END $$;
CREATE TRIGGER guard_legal_pages BEFORE INSERT OR UPDATE OR DELETE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.guard_legal_pages();
CREATE OR REPLACE FUNCTION public.guard_managed_by() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.managed_by IS DISTINCT FROM OLD.managed_by AND coalesce(public.shop_access_role(NEW.id),'') <> 'owner' THEN
    RAISE EXCEPTION 'Alleen de eigenaar mag "Beheerd door" wijzigen';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_managed_by BEFORE UPDATE ON public.shops FOR EACH ROW EXECUTE FUNCTION public.guard_managed_by();