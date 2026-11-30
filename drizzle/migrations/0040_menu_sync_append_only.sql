CREATE OR REPLACE FUNCTION public.shop_menu_sync(_shop uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare base jsonb; current_menu jsonb; extra jsonb;
begin
  select coalesce(menu_base,'[]'::jsonb), coalesce(menu,'[]'::jsonb) into base, current_menu from shops where id = _shop;
  with present as (
    select lower(trim(split_part(e,'>',1))) n from jsonb_array_elements_text(current_menu) e
    union select lower(trim(substr(e, position('>' in e)+1))) from jsonb_array_elements_text(current_menu) e where position('>' in e)>0),
  actief as (
    select category, min(created_at) eerst from products
    where shop_id = _shop and active and coalesce(trim(category),'') <> '' group by category)
  select jsonb_agg(a.category order by a.eerst) into extra from actief a
  where lower(trim(a.category)) not in (select n from present);
  if extra is null then return; end if;
  update shops set menu = current_menu || extra,
    menu_base = base || coalesce((select jsonb_agg(e) from jsonb_array_elements_text(extra) e where not base ? e), '[]'::jsonb)
  where id = _shop;
end $function$;