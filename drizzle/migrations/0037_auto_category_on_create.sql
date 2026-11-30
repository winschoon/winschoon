ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_auto boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.product_words(_t text) RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  select coalesce(array_agg(distinct w), '{}') from regexp_split_to_table(lower(coalesce(_t,'')), '[^[:alnum:]]+') w where length(w) >= 3
$$;

CREATE OR REPLACE FUNCTION public.product_auto_category(_shop uuid, _name text, _description text, _category text, _skip uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
declare entries jsonb; best text; best_score numeric := 0; c record; score numeric; nw text[]; dw text[]; cw text[]; tw text[];
begin
  select coalesce(menu,'[]'::jsonb) into entries from shops where id=_shop;
  create temp table if not exists _cands(name text, is_sub boolean) on commit drop;
  truncate _cands;
  insert into _cands select distinct trim(case when position('>' in e)>0 then substr(e, position('>' in e)+1) else e end), position('>' in e)>0
    from jsonb_array_elements_text(entries) e where trim(e)<>'';
  insert into _cands select distinct trim(split_part(e,'>',1)), false from jsonb_array_elements_text(entries) e
    where position('>' in e)>0 and trim(split_part(e,'>',1))<>'' and not exists (select 1 from _cands x where x.name=trim(split_part(e,'>',1)));
  delete from _cands where name='';
  if coalesce(trim(_category),'')<>'' and exists (select 1 from _cands where lower(name)=lower(trim(_category))) then return null; end if;
  nw := product_words(_name || ' ' || coalesce(_category,'')); dw := product_words(_description);
  for c in select * from _cands loop
    cw := product_words(c.name);
    score := 3 * (select count(*) from unnest(cw) w where w = any(nw) or exists (select 1 from unnest(nw) n where length(w)>=4 and (n like w||'%' or w like n||'%')))
           + (select count(*) from unnest(cw) w where w = any(dw));
    select coalesce(max((select count(*) from unnest(product_words(p.name)) w where w = any(nw))),0) into tw
      from (select name from products where shop_id=_shop and category=c.name and id is distinct from _skip limit 50) p;
    score := score + least(coalesce((tw)[1]::numeric,0),3);
    if c.is_sub then score := score + 0.5; end if;
    if score > best_score then best_score := score; best := c.name; end if;
  end loop;
  if best_score >= 2 then return best; end if;
  return null;
end $$;
REVOKE ALL ON FUNCTION public.product_auto_category(uuid,text,text,text,uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.products_fit_menu()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare s record; hit text;
begin
  if tg_op = 'UPDATE' then
    -- A changed category is a manual choice and is never auto-assigned again.
    if new.category is distinct from old.category then new.category_auto := false; end if;
  else
    new.category_auto := false;
    hit := product_auto_category(new.shop_id, new.name, new.description, new.category, new.id);
    if hit is not null then new.category := hit; new.category_auto := true; end if;
  end if;
  if coalesce(trim(new.category),'') <> '' then return new; end if;
  select menu, menu_base into s from shops where id = new.shop_id;
  hit := menu_match(coalesce(s.menu_base,'[]'::jsonb) || coalesce(s.menu,'[]'::jsonb), '', coalesce(new.is_digital,false));
  new.category := coalesce(hit, case when coalesce(new.is_digital,false) then 'Digitaal' else 'Overig' end);
  return new;
end $function$;