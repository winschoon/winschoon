-- Run against the database; fixture writes and role changes roll back.
DO $test$
DECLARE hidden_book uuid := gen_random_uuid(); hidden_recording uuid := gen_random_uuid(); public_recording uuid; role_name text; visible boolean;
BEGIN
  SELECT id INTO public_recording FROM public.library_recordings LIMIT 1;
  IF public_recording IS NULL THEN RAISE EXCEPTION 'Public recording fixture missing'; END IF;
  BEGIN
    INSERT INTO public.library_products(id,title,handle,description,product_type,original_price,language,reading_content,source_id)
    VALUES(hidden_book,'Access test',hidden_book::text,'','Private',0,'nl','',hidden_book::text);
    INSERT INTO public.library_recordings(id,product_id,language,page_url)
    VALUES(hidden_recording,hidden_book,'nl','https://www.winschoon.com/pages/gratis-lezen-access-test-nl');
    FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
      PERFORM set_config('role',role_name,true);
      SELECT EXISTS(SELECT 1 FROM public.library_recordings WHERE id=hidden_recording) INTO visible;
      IF visible THEN RAISE EXCEPTION 'Non-public book recording exposed'; END IF;
      SELECT EXISTS(SELECT 1 FROM public.library_recordings WHERE id=public_recording) INTO visible;
      IF NOT visible THEN RAISE EXCEPTION 'Free public recording inaccessible'; END IF;
      PERFORM set_config('role','postgres',true);
    END LOOP;
    RAISE EXCEPTION USING ERRCODE='Z0001',MESSAGE='Rollback successful access checks';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
  END;
END $test$;