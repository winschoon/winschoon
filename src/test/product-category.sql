-- Regression check: all writes are rolled back, including menu synchronization.
DO $test$
DECLARE target public.products%ROWTYPE; saved_category text; saved_menu jsonb;
BEGIN
  SELECT * INTO target FROM public.products WHERE is_digital AND active LIMIT 1;
  IF target.id IS NULL THEN RAISE EXCEPTION 'Digital fixture missing'; END IF;
  BEGIN
    UPDATE public.shops SET menu = '["Printables > Puzzels"]'::jsonb WHERE id = target.shop_id;
    UPDATE public.products SET category = 'Puzzels' WHERE id = target.id;
    SELECT category INTO saved_category FROM public.products WHERE id = target.id;
    IF saved_category IS DISTINCT FROM 'Puzzels' THEN RAISE EXCEPTION 'Explicit category overwritten'; END IF;
    SELECT menu INTO saved_menu FROM public.shops WHERE id = target.shop_id;
    IF NOT saved_menu ? 'Printables > Puzzels' THEN RAISE EXCEPTION 'Submenu lost on product save'; END IF;
    UPDATE public.products SET category = 'E-books' WHERE id = target.id;
    SELECT category INTO saved_category FROM public.products WHERE id = target.id;
    IF saved_category IS DISTINCT FROM 'E-books' THEN RAISE EXCEPTION 'Category update not persisted'; END IF;
    RAISE EXCEPTION USING ERRCODE = 'Z0001', MESSAGE = 'Roll back successful regression check';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
  END;
END $test$;