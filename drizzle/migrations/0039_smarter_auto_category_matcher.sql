CREATE OR REPLACE FUNCTION public.product_match_words(_t text)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  select coalesce(array_agg(distinct w), '{}') from regexp_split_to_table(lower(coalesce(_t,'')), '[^[:alnum:]]+') w
  where length(w) >= 3 and w !~ '^[0-9]+$' and w <> all (array['pdf','printbaar','printbare','werkboek','ebook','book','voor','kinderen','het','een','met','van','set','and','the','for','boek','boeken','bundel','pakket','printable','printables','digitaal','download'])
$$;

CREATE OR REPLACE FUNCTION public.product_word_stem(_w text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  select case when length(_w) > 5 and _w ~ '(en|es)$' then left(_w, length(_w)-2)
              when length(_w) > 4 and _w ~ '[se]$' then left(_w, length(_w)-1) else _w end
$$;

CREATE OR REPLACE FUNCTION public.product_auto_category(_shop uuid, _name text, _description text, _category text, _skip uuid)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
declare entries jsonb; best text; best_score numeric := 0; c record; score numeric; nw text[]; dw text[]; cw text[]; overlap numeric; desc_hits numeric;
begin
  select coalesce(menu,'[]'::jsonb) into entries from shops where id=_shop;
  nw := product_match_words(_name); dw := product_match_words(_description);
  if cardinality(nw) = 0 then return null; end if;
  for c in
    with raw as (select trim(e) e from jsonb_array_elements_text(entries) e where trim(e)<>''),
    cands as (
      select trim(substr(e, position('>' in e)+1)) as name, true as is_sub from raw where position('>' in e)>0
      union select trim(split_part(e,'>',1)), false from raw where position('>' in e)>0
      union select e, false from raw where position('>' in e)=0)
    select name, bool_or(is_sub) is_sub from cands where name<>'' group by name
  loop
    if coalesce(trim(_category),'')<>'' and lower(c.name)=lower(trim(_category)) then return null; end if;
    cw := array(select product_word_stem(w) from unnest(product_match_words(c.name)) w where length(product_word_stem(w)) >= 4);
    -- 1) category name (stem) inside a title word: strongest signal
    score := 10 * (select count(*) from unnest(cw) s where exists (select 1 from unnest(nw) n where position(s in n) > 0));
    -- 2) title words shared with existing product titles in this category (synonyms such as sudoku/doolhof)
    select count(*) into overlap from unnest(nw) n where length(n) >= 5 and exists (
      select 1 from products p, unnest(product_match_words(p.name)) pw
      where p.shop_id=_shop and p.category=c.name and p.id is distinct from _skip
        and (pw = n or (length(pw) >= 5 and (position(n in pw) > 0 or position(pw in n) > 0))));
    score := score + 2 * least(overlap, 3);
    -- 3) description only as weak tie-breaker
    desc_hits := (select count(*) from unnest(cw) s where exists (select 1 from unnest(dw) d where position(s in d) > 0));
    score := score + 0.5 * least(desc_hits, 1);
    if c.is_sub then score := score + 0.1; end if;
    if score > best_score then best_score := score; best := c.name; end if;
  end loop;
  if best_score >= 2 then return best; end if;
  return null;
end $$;
REVOKE ALL ON FUNCTION public.product_auto_category(uuid,text,text,text,uuid) FROM PUBLIC, anon, authenticated;