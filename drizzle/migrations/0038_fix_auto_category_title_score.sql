CREATE OR REPLACE FUNCTION public.product_auto_category(_shop uuid, _name text, _description text, _category text, _skip uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
declare entries jsonb; best text; best_score numeric := 0; c record; score numeric; nw text[]; dw text[]; cw text[]; ts numeric;
begin
  select coalesce(menu,'[]'::jsonb) into entries from shops where id=_shop;
  nw := product_words(coalesce(_name,'') || ' ' || coalesce(_category,'')); dw := product_words(_description);
  for c in
    with raw as (select trim(e) e from jsonb_array_elements_text(entries) e where trim(e)<>''),
    cands as (
      select trim(substr(e, position('>' in e)+1)) as name, true as is_sub from raw where position('>' in e)>0
      union select trim(split_part(e,'>',1)), false from raw where position('>' in e)>0
      union select e, false from raw where position('>' in e)=0)
    select name, bool_or(is_sub) is_sub from cands where name<>'' group by name
  loop
    if coalesce(trim(_category),'')<>'' and lower(c.name)=lower(trim(_category)) then return null; end if;
    cw := product_words(c.name);
    score := 3 * (select count(*) from unnest(cw) w where w = any(nw) or exists (select 1 from unnest(nw) n where length(w)>=4 and length(n)>=4 and (n like w||'%' or w like n||'%')))
           + (select count(*) from unnest(cw) w where w = any(dw));
    select coalesce(max((select count(*) from unnest(product_words(p.name)) w where w = any(nw))),0) into ts
      from (select name from products where shop_id=_shop and category=c.name and id is distinct from _skip limit 50) p;
    score := score + least(ts, 3);
    if c.is_sub then score := score + 0.5; end if;
    if score > best_score then best_score := score; best := c.name; end if;
  end loop;
  if best_score >= 2 then return best; end if;
  return null;
end $$;
REVOKE ALL ON FUNCTION public.product_auto_category(uuid,text,text,text,uuid) FROM PUBLIC, anon, authenticated;