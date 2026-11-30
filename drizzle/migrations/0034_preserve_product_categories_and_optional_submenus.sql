CREATE OR REPLACE FUNCTION public.products_fit_menu()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare s record; hit text;
begin
  -- Explicit categories belong to the editor/importer, not fuzzy menu matching.
  if coalesce(trim(new.category),'') <> '' then return new; end if;
  select menu, menu_base into s from shops where id = new.shop_id;
  hit := menu_match(coalesce(s.menu_base,'[]'::jsonb) || coalesce(s.menu,'[]'::jsonb), '', coalesce(new.is_digital,false));
  new.category := coalesce(hit, case when coalesce(new.is_digital,false) then 'Digitaal' else 'Overig' end);
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.shop_menu_sync(_shop uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare base jsonb; current_menu jsonb; nieuw jsonb;
begin
  select coalesce(menu_base,'[]'::jsonb), coalesce(menu,'[]'::jsonb) into base, current_menu from shops where id = _shop;
  with actief as (
    select category, count(*) n, min(created_at) eerst from products
    where shop_id = _shop and active and coalesce(category,'') <> '' group by category),
  submenu as (
    select b.item, b.ord from jsonb_array_elements_text(current_menu) with ordinality b(item,ord)
    where position('>' in b.item)>0 and trim(split_part(b.item,'>',1))<>'' and trim(substr(b.item,position('>' in b.item)+1))<>''),
  basis as (
    select b.item, b.ord from jsonb_array_elements_text(base) with ordinality b(item, ord)
    where position('>' in b.item)=0 and exists (select 1 from actief a where a.category = b.item)
    and not exists (select 1 from submenu s where a_category_matches_submenu(b.item,s.item))),
  extra as (
    select a.category item, 1000 + row_number() over (order by a.n desc, a.eerst) ord from actief a
    where not exists (select 1 from jsonb_array_elements_text(base) x where x = a.category)
    and not exists (select 1 from submenu s where a.category = trim(split_part(s.item,'>',1)) or a.category = trim(substr(s.item,position('>' in s.item)+1))))
  select coalesce(jsonb_agg(item order by ord), '[]'::jsonb) into nieuw from (select * from submenu union all select * from basis union all select * from extra) z;
  update shops set menu = nieuw,
    menu_base = base || coalesce((select jsonb_agg(e) from jsonb_array_elements_text(nieuw) e where not base ? e and position('>' in e)=0), '[]'::jsonb)
  where id = _shop and menu is distinct from nieuw;
end $function$;