-- Rolled-back check via the insert trigger: psql -v ON_ERROR_STOP=1 -f src/test/auto-category.sql
begin;
do $$ declare s uuid := (select id from shops where slug='kleinkunst'); r text;
begin
  insert into products(shop_id,slug,name,description,price_cents,category,is_digital) values
   (s,'t-sudoku','Sudoku puzzelboek voor kinderen printbare PDF','',300,'',true),
   (s,'t-klok','Klokkijken oefenboek','',300,'',true);
  select category into r from products where shop_id=s and slug='t-sudoku';
  if r is distinct from 'Puzzels' then raise exception 'Sudoku -> % (verwacht Puzzels)', r; end if;
  select category into r from products where shop_id=s and slug='t-klok';
  if r is distinct from 'Rekenen & taal' then raise exception 'Klokkijken -> % (verwacht Rekenen & taal)', r; end if;
  if not (select bool_and(category_auto) from products where shop_id=s and slug in ('t-sudoku','t-klok')) then raise exception 'category_auto niet gezet'; end if;
  raise notice 'auto-category ok';
end $$;
rollback;
