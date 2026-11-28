CREATE TABLE public.shop_autopilot_settings (
 shop_id uuid PRIMARY KEY REFERENCES public.shops(id) ON DELETE CASCADE,
 niches text[] NOT NULL CHECK (cardinality(niches) BETWEEN 1 AND 3),
 digital_per_week integer NOT NULL DEFAULT 3 CHECK (digital_per_week BETWEEN 0 AND 20),
 digital_price_cents integer NOT NULL DEFAULT 995 CHECK (digital_price_cents BETWEEN 1 AND 1000000),
 enabled boolean NOT NULL DEFAULT true,
 doctor_enabled boolean NOT NULL DEFAULT true,
 social_enabled boolean NOT NULL DEFAULT true,
 revision integer NOT NULL DEFAULT 1,
 last_doctor_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,UPDATE ON public.shop_autopilot_settings TO authenticated;
GRANT ALL ON public.shop_autopilot_settings TO service_role;
ALTER TABLE public.shop_autopilot_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shop members read autopilot preferences" ON public.shop_autopilot_settings FOR SELECT TO authenticated USING (public.can_view_shop(shop_id));
CREATE POLICY "Shop owners change autopilot preferences" ON public.shop_autopilot_settings FOR UPDATE TO authenticated USING (public.shop_access_role(shop_id)='owner') WITH CHECK (public.shop_access_role(shop_id)='owner');
CREATE TABLE public.shop_autopilot_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
 planned_id uuid NOT NULL DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK (kind IN ('onboarding','digital','social')),
 status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','generating','assembling','completed','paused','error','cancelled')),
 niches text[] NOT NULL CHECK (cardinality(niches) BETWEEN 1 AND 3),
 language text NOT NULL DEFAULT 'nl' CHECK (language IN ('nl','en','ps')),
 contact_email text NOT NULL,
 period text NOT NULL DEFAULT '',
 slot integer NOT NULL DEFAULT 1,
 revision integer NOT NULL DEFAULT 1,
 content jsonb,
 reason text,
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 finished_at timestamptz,
 UNIQUE (shop_id,kind,period,slot)
);
GRANT SELECT ON public.shop_autopilot_jobs TO authenticated;
GRANT ALL ON public.shop_autopilot_jobs TO service_role;
ALTER TABLE public.shop_autopilot_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and members read private autopilot progress" ON public.shop_autopilot_jobs FOR SELECT TO authenticated USING ((shop_id IS NULL AND user_id=auth.uid()) OR (shop_id IS NOT NULL AND public.can_view_shop(shop_id)) OR public.has_role(auth.uid(),'admin'));
CREATE INDEX shop_autopilot_due_jobs ON public.shop_autopilot_jobs(status,next_attempt_at,created_at);
CREATE TABLE public.shop_autopilot_runtime (
 key text PRIMARY KEY,
 lease_owner uuid,
 lease_until timestamptz,
 paused_reason text,
 resume_after timestamptz,
 usd_to_eur numeric NOT NULL DEFAULT 0 CHECK (usd_to_eur BETWEEN 0 AND 5)
);
GRANT SELECT ON public.shop_autopilot_runtime TO authenticated;
GRANT ALL ON public.shop_autopilot_runtime TO service_role;
ALTER TABLE public.shop_autopilot_runtime ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Platform owner reads queue configuration" ON public.shop_autopilot_runtime FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
INSERT INTO public.shop_autopilot_runtime(key) VALUES('queue'),('doctor-0'),('doctor-1'),('doctor-2'),('doctor-3'),('doctor-4'),('doctor-5'),('doctor-6'),('doctor-7'),('doctor-8'),('doctor-9');
CREATE FUNCTION public.claim_autopilot_job(_lease uuid,_job uuid DEFAULT NULL,_scheduled boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE selected uuid; state public.shop_autopilot_runtime;
BEGIN
 SELECT * INTO state FROM public.shop_autopilot_runtime WHERE key='queue' FOR UPDATE;
 IF state.paused_reason IS NOT NULL THEN
  IF _scheduled AND state.resume_after IS NOT NULL AND state.resume_after<=now() THEN
   UPDATE public.shop_autopilot_runtime SET paused_reason=NULL,resume_after=NULL WHERE key='queue';
  ELSE RETURN NULL; END IF;
 END IF;
 IF state.lease_until>now() AND state.lease_owner IS DISTINCT FROM _lease THEN RETURN NULL; END IF;
 IF state.lease_until<=now() AND EXISTS(SELECT 1 FROM public.shop_autopilot_jobs WHERE status='generating') THEN
  UPDATE public.shop_autopilot_jobs SET status='paused',reason='Onderbroken AI-uitkomst; geen automatische herhaling.' WHERE status='generating';
  UPDATE public.shop_autopilot_runtime SET paused_reason='Onderbroken AI-uitkomst; platformcontrole nodig.',resume_after=NULL,lease_owner=NULL,lease_until=NULL WHERE key='queue';
  RETURN NULL;
 END IF;
 SELECT id INTO selected FROM public.shop_autopilot_jobs j WHERE (_job IS NULL OR j.id=_job) AND j.status IN ('queued','assembling') AND j.next_attempt_at<=now()
 AND (j.shop_id IS NULL OR j.kind='onboarding' OR EXISTS(SELECT 1 FROM public.shop_autopilot_settings a JOIN public.shops s ON s.id=a.shop_id WHERE a.shop_id=j.shop_id AND a.enabled AND a.revision=j.revision AND s.owner_id=j.user_id))
 ORDER BY CASE WHEN j.status='assembling' THEN 0 ELSE 1 END,j.created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF selected IS NULL THEN RETURN NULL; END IF;
 UPDATE public.shop_autopilot_runtime SET lease_owner=_lease,lease_until=now()+interval '10 minutes' WHERE key='queue';
 UPDATE public.shop_autopilot_jobs SET status=CASE WHEN content IS NULL THEN 'generating' ELSE 'assembling' END,attempts=attempts+1,reason=NULL WHERE id=selected;
 RETURN selected;
END; $$;
REVOKE ALL ON FUNCTION public.claim_autopilot_job(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_autopilot_job(uuid,uuid,boolean) TO service_role;
CREATE FUNCTION public.complete_autopilot_shop(_job uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.shop_autopilot_jobs; c jsonb; s uuid; p jsonb; fx numeric; supplier_pause text;
BEGIN
 SELECT * INTO j FROM public.shop_autopilot_jobs WHERE id=_job FOR UPDATE;
 IF j.status='completed' THEN RETURN j.shop_id; END IF;
 IF j.kind<>'onboarding' OR j.status<>'assembling' OR j.content IS NULL THEN RAISE EXCEPTION 'Request not ready'; END IF;
 c:=j.content;
 IF EXISTS(SELECT 1 FROM public.shops WHERE lower(name)=lower(c->>'name') AND id<>j.planned_id) THEN RAISE EXCEPTION 'Name already taken'; END IF;
 IF EXISTS(SELECT 1 FROM public.shops WHERE (slug=c->>'slug' OR requested_domain=(c->>'slug')||'.winschoon.com' OR verified_domain=(c->>'slug')||'.winschoon.com') AND id<>j.planned_id) THEN RAISE EXCEPTION 'Address already taken'; END IF;
 INSERT INTO public.shops(id,owner_id,slug,name,niche,language,theme,primary_color,accent_color,slogan,about,menu,logo_svg,logo_variants,contact_email,requested_domain,title_template,published)
 VALUES(j.planned_id,j.user_id,c->>'slug',c->>'name',array_to_string(j.niches,' · '),j.language,c->>'theme',c->>'primary',c->>'accent',c->>'slogan',c->>'about',c->'menu',c->>'logo_svg',c->'logo_variants',j.contact_email,(c->>'slug')||'.winschoon.com','{page} | {shop}',true)
 ON CONFLICT(id) DO NOTHING;
 s:=j.planned_id;
 FOR p IN SELECT value FROM jsonb_array_elements(c->'pages') LOOP
  INSERT INTO public.pages(shop_id,slug,title,body) VALUES(s,p->>'slug',p->>'title',p->>'body') ON CONFLICT(shop_id,slug) DO NOTHING;
 END LOOP;
 INSERT INTO public.shop_autopilot_settings(shop_id,niches) VALUES(s,j.niches) ON CONFLICT(shop_id) DO NOTHING;
 SELECT usd_to_eur INTO fx FROM public.shop_autopilot_runtime WHERE key='queue';
 SELECT paused_reason INTO supplier_pause FROM public.cj_runtime WHERE key='worker';
 INSERT INTO public.cj_settings(shop_id,enabled,keywords,usd_to_eur,auto_publish,paused_reason,daily_target)
 VALUES(s,fx>0 AND supplier_pause IS NULL,j.niches,fx,true,CASE WHEN fx<=0 THEN 'Wacht op de platformkoers USD/EUR' ELSE supplier_pause END,10) ON CONFLICT(shop_id) DO NOTHING;
 INSERT INTO public.shop_apps(shop_id,app_key,enabled,settings) SELECT s,key,true,CASE WHEN key='social' THEN '{"mode":"auto"}'::jsonb ELSE '{}'::jsonb END FROM public.apps WHERE key IN ('social','ai-digital') ON CONFLICT(shop_id,app_key) DO NOTHING;
 UPDATE public.shop_autopilot_jobs SET shop_id=s,status='completed',finished_at=now() WHERE id=_job;
 RETURN s;
END; $$;
REVOKE ALL ON FUNCTION public.complete_autopilot_shop(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_autopilot_shop(uuid) TO service_role;