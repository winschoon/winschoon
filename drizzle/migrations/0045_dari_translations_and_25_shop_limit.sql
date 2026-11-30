ALTER TABLE public.shop_autopilot_jobs DROP CONSTRAINT shop_autopilot_jobs_language_check;
ALTER TABLE public.shop_autopilot_jobs ADD CONSTRAINT shop_autopilot_jobs_language_check CHECK (language IN ('nl','en','ps','fa'));

CREATE OR REPLACE FUNCTION public.enqueue_owner_autopilot(_id uuid,_user uuid,_email text,_niches text[],_language text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE existing uuid; BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
 IF cardinality(_niches) NOT BETWEEN 1 AND 3 OR _language NOT IN ('nl','en','ps','fa') THEN RAISE EXCEPTION 'Invalid request'; END IF;
 IF public.has_role(_user,'admin') AND (SELECT count(*) FROM public.shops WHERE owner_id=_user)>=25 THEN RAISE EXCEPTION 'Maximum of 25 shops reached'; END IF;
 SELECT id INTO existing FROM public.shop_autopilot_jobs WHERE user_id=_user AND kind='onboarding' AND status IN ('queued','generating','assembling','paused') ORDER BY created_at LIMIT 1;
 IF existing IS NOT NULL THEN RETURN existing; END IF;
 IF EXISTS(SELECT 1 FROM public.shop_autopilot_jobs WHERE id=_id AND user_id<>_user) THEN RAISE EXCEPTION 'Request unavailable'; END IF;
 INSERT INTO public.shop_autopilot_jobs(id,user_id,niches,language,contact_email,kind) VALUES(_id,_user,_niches,_language,_email,'onboarding') ON CONFLICT(id) DO NOTHING;
 RETURN _id;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_owner_autopilot(uuid,uuid,text,text[],text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_owner_autopilot(uuid,uuid,text,text[],text) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_autopilot_job(_lease uuid,_job uuid DEFAULT NULL,_scheduled boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE selected uuid; state public.shop_autopilot_runtime;
BEGIN
 SELECT * INTO state FROM public.shop_autopilot_runtime WHERE key='queue' FOR UPDATE;
 IF state.paused_reason IS NOT NULL THEN
  IF _scheduled AND state.resume_after IS NOT NULL AND state.resume_after<=now() THEN
   UPDATE public.shop_autopilot_runtime SET paused_reason=NULL,resume_after=NULL WHERE key='queue';
  ELSIF _job IS NULL OR _scheduled THEN RETURN NULL;
  END IF;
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

CREATE TABLE public.product_translations (
 product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
 language text NOT NULL CHECK (language IN ('en','ps','fa')),
 source_hash text NOT NULL,
 name text NOT NULL,
 description text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(product_id,language)
);
GRANT SELECT ON public.product_translations TO anon,authenticated;
GRANT ALL ON public.product_translations TO service_role;
ALTER TABLE public.product_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public translations for visible products" ON public.product_translations FOR SELECT TO anon,authenticated USING (EXISTS (SELECT 1 FROM public.products p JOIN public.shops s ON s.id=p.shop_id WHERE p.id=product_id AND p.active AND s.published));

CREATE TABLE public.translation_quota (
 day text PRIMARY KEY,
 used integer NOT NULL DEFAULT 0 CHECK (used BETWEEN 0 AND 40)
);
GRANT ALL ON public.translation_quota TO service_role;
ALTER TABLE public.translation_quota ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_translation_quota(_count integer) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE current_day text; BEGIN
 IF _count<1 OR _count>8 THEN RETURN false; END IF;
 current_day:=to_char((now() AT TIME ZONE 'Europe/Amsterdam'),'YYYY-MM-DD');
 INSERT INTO public.translation_quota(day,used) VALUES(current_day,0) ON CONFLICT(day) DO NOTHING;
 UPDATE public.translation_quota SET used=used+_count WHERE day=current_day AND used+_count<=40;
 RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.claim_translation_quota(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_translation_quota(integer) TO service_role;