CREATE FUNCTION public.enqueue_owner_autopilot(_id uuid,_user uuid,_email text,_niches text[],_language text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE existing uuid; BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_user::text,0));
 IF cardinality(_niches) NOT BETWEEN 1 AND 3 OR _language NOT IN ('nl','en','ps') THEN RAISE EXCEPTION 'Invalid request'; END IF;
 IF public.has_role(_user,'admin') AND (SELECT count(*) FROM public.shops WHERE owner_id=_user)>=10 THEN RAISE EXCEPTION 'Use manual ten-shop batches'; END IF;
 SELECT id INTO existing FROM public.shop_autopilot_jobs WHERE user_id=_user AND kind='onboarding' AND status IN ('queued','generating','assembling','paused') ORDER BY created_at LIMIT 1;
 IF existing IS NOT NULL THEN RETURN existing; END IF;
 IF EXISTS(SELECT 1 FROM public.shop_autopilot_jobs WHERE id=_id AND user_id<>_user) THEN RAISE EXCEPTION 'Request unavailable'; END IF;
 INSERT INTO public.shop_autopilot_jobs(id,user_id,niches,language,contact_email,kind) VALUES(_id,_user,_niches,_language,_email,'onboarding') ON CONFLICT(id) DO NOTHING;
 RETURN _id;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_owner_autopilot(uuid,uuid,text,text[],text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_owner_autopilot(uuid,uuid,text,text[],text) TO service_role;
CREATE FUNCTION public.complete_autopilot_digital(_job uuid,_product jsonb,_cover text,_download text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.shop_autopilot_jobs; a public.shop_autopilot_settings; owner uuid;
BEGIN
 SELECT * INTO j FROM public.shop_autopilot_jobs WHERE id=_job FOR UPDATE;
 IF j.status='completed' THEN RETURN true; END IF;
 IF j.kind<>'digital' OR j.status<>'assembling' THEN RETURN false; END IF;
 SELECT * INTO a FROM public.shop_autopilot_settings WHERE shop_id=j.shop_id FOR UPDATE;
 SELECT owner_id INTO owner FROM public.shops WHERE id=j.shop_id FOR UPDATE;
 IF owner IS DISTINCT FROM j.user_id OR a.revision<>j.revision OR NOT a.enabled THEN
  UPDATE public.shop_autopilot_jobs SET status='cancelled',reason='Eigenaar of richtingen gewijzigd.' WHERE id=_job; RETURN false;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.shop_autopilot_jobs WHERE id=_job AND content IS NOT NULL) OR length(_product->>'title') NOT BETWEEN 1 AND 200 OR (_product->>'format') NOT IN ('pdf','app') THEN RAISE EXCEPTION 'Invalid saved output'; END IF;
 INSERT INTO public.products(id,shop_id,slug,name,description,price_cents,category,is_digital,active,digital_format,reading_content,image_url,image_alt,seo_title,seo_description)
 VALUES(j.planned_id,j.shop_id,'digitaal-'||left(j.id::text,12),_product->>'title',_product->>'description',a.digital_price_cents,j.niches[1+((j.slot-1)%cardinality(j.niches))],true,true,_product->>'format',_product->>'content',_cover,_product->>'title',_product->>'title',left(_product->>'description',160))
 ON CONFLICT(id) DO NOTHING;
 IF _download IS NOT NULL THEN INSERT INTO public.product_files(product_id,shop_id,url) VALUES(j.planned_id,j.shop_id,_download) ON CONFLICT(product_id) DO NOTHING; END IF;
 UPDATE public.shop_autopilot_jobs SET status='completed',finished_at=now() WHERE id=_job;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.complete_autopilot_digital(uuid,jsonb,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_autopilot_digital(uuid,jsonb,text,text) TO service_role;