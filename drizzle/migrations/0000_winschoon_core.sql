CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  locale text NOT NULL DEFAULT 'nl',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]([a-z0-9-]{0,46}[a-z0-9])?$'),
  name text NOT NULL,
  slogan text,
  niche text,
  about text,
  language text NOT NULL DEFAULT 'nl',
  theme text NOT NULL DEFAULT 'modern' CHECK (theme IN ('modern','warm','minimal','bold')),
  primary_color text NOT NULL DEFAULT '#e85d3f',
  accent_color text NOT NULL DEFAULT '#2f2a4a',
  logo_svg text,
  logo_url text,
  menu jsonb NOT NULL DEFAULT '[]'::jsonb,
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  contact_email text,
  is_demo boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shops_owner_idx ON public.shops (owner_id);
CREATE INDEX shops_name_trgm ON public.shops USING gin (name extensions.gin_trgm_ops);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  image_url text,
  category text,
  is_digital boolean NOT NULL DEFAULT false,
  download_url text,
  is_affiliate boolean NOT NULL DEFAULT false,
  affiliate_url text,
  supplier text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, slug)
);
CREATE INDEX products_shop_idx ON public.products (shop_id);
CREATE INDEX products_name_trgm ON public.products USING gin (name extensions.gin_trgm_ops);
CREATE INDEX products_desc_trgm ON public.products USING gin (description extensions.gin_trgm_ops);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  address text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'nieuw',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_shop_idx ON public.orders (shop_id, created_at DESC);

CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, slug)
);
CREATE INDEX pages_shop_idx ON public.pages (shop_id);

CREATE TABLE public.short_links (
  code text PRIMARY KEY CHECK (code ~ '^[a-zA-Z0-9_-]{3,32}$'),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  clicks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX short_links_shop_idx ON public.short_links (shop_id);
CREATE INDEX short_links_product_idx ON public.short_links (product_id);

CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  shop_id uuid REFERENCES public.shops(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_user_idx ON public.support_messages (user_id);
CREATE INDEX support_shop_idx ON public.support_messages (shop_id);

GRANT SELECT ON public.shops, public.products, public.pages, public.short_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shops, public.products, public.pages, public.short_links TO authenticated;
GRANT INSERT ON public.orders, public.support_messages TO anon;
GRANT SELECT, INSERT, UPDATE ON public.orders, public.support_messages TO authenticated;
GRANT ALL ON public.shops, public.products, public.pages, public.short_links, public.orders, public.support_messages TO service_role;

ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.short_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_shop_owner(_shop uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.shops WHERE id = _shop AND owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
$$;
CREATE OR REPLACE FUNCTION public.is_shop_public(_shop uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.shops WHERE id = _shop AND published)
$$;

CREATE POLICY "Public shops readable" ON public.shops FOR SELECT TO anon, authenticated
  USING (published OR owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Create own shop" ON public.shops FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND is_demo = false);
CREATE POLICY "Owner updates shop" ON public.shops FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Owner deletes shop" ON public.shops FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public products readable" ON public.products FOR SELECT TO anon, authenticated
  USING ((active AND public.is_shop_public(shop_id)) OR public.is_shop_owner(shop_id));
CREATE POLICY "Owner inserts products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner updates products" ON public.products FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner deletes products" ON public.products FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));

CREATE POLICY "Public pages readable" ON public.pages FOR SELECT TO anon, authenticated
  USING (public.is_shop_public(shop_id) OR public.is_shop_owner(shop_id));
CREATE POLICY "Owner inserts pages" ON public.pages FOR INSERT TO authenticated WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner updates pages" ON public.pages FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner deletes pages" ON public.pages FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));

CREATE POLICY "Public links readable" ON public.short_links FOR SELECT TO anon, authenticated
  USING (public.is_shop_public(shop_id) OR public.is_shop_owner(shop_id));
CREATE POLICY "Owner inserts links" ON public.short_links FOR INSERT TO authenticated WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner updates links" ON public.short_links FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner deletes links" ON public.short_links FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));

CREATE POLICY "Anyone places orders" ON public.orders FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'nieuw' AND public.is_shop_public(shop_id));
CREATE POLICY "Owner reads orders" ON public.orders FOR SELECT TO authenticated USING (public.is_shop_owner(shop_id));
CREATE POLICY "Owner updates orders" ON public.orders FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));

CREATE POLICY "Anyone sends support" ON public.support_messages FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'open' AND (user_id IS NULL OR user_id = auth.uid()));
CREATE POLICY "Read own or admin support" ON public.support_messages FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin updates support" ON public.support_messages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Order totals are always computed from real prices, never trusted from the client.
CREATE OR REPLACE FUNCTION public.compute_order_total()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE clean jsonb := '[]'::jsonb; total integer := 0; it jsonb; p record; q integer;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.items := OLD.items; NEW.total_cents := OLD.total_cents; NEW.shop_id := OLD.shop_id;
    RETURN NEW;
  END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(COALESCE(NEW.items, '[]'::jsonb)) LOOP
    q := GREATEST(1, LEAST(99, COALESCE((it->>'qty')::int, 1)));
    SELECT id, name, price_cents INTO p FROM public.products
      WHERE id = (it->>'product_id')::uuid AND shop_id = NEW.shop_id AND active AND NOT is_affiliate;
    IF FOUND THEN
      clean := clean || jsonb_build_object('product_id', p.id, 'name', p.name, 'qty', q, 'price_cents', p.price_cents);
      total := total + p.price_cents * q;
    END IF;
  END LOOP;
  IF jsonb_array_length(clean) = 0 THEN RAISE EXCEPTION 'Order has no valid products'; END IF;
  NEW.items := clean; NEW.total_cents := total;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_compute_total BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.compute_order_total();

CREATE OR REPLACE FUNCTION public.resolve_short_link(_code text)
RETURNS TABLE (shop_slug text, product_slug text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.short_links SET clicks = clicks + 1 WHERE code = _code;
  RETURN QUERY SELECT s.slug, p.slug FROM public.short_links l
    JOIN public.shops s ON s.id = l.shop_id AND s.published
    JOIN public.products p ON p.id = l.product_id
    WHERE l.code = _code;
END $$;
GRANT EXECUTE ON FUNCTION public.resolve_short_link(text) TO anon, authenticated;

INSERT INTO public.shops (slug,name,slogan,niche,theme,primary_color,accent_color,language,is_demo,menu) VALUES
('weekvonkje','Weekvonkje','Wekelijkse planners en printables voor een overzichtelijk leven','Planners & printables','modern','#e85d3f','#2f2a4a','nl',true,'["Accessoires","Planners","Printables"]'::jsonb),
('kastkompas','Kastkompas','Rust in huis, kast voor kast','Huis organiseren','minimal','#3f7d6e','#1f2b28','nl',true,'["Digitaal","Gang","Keuken","Kledingkast","Labels","Opbergen"]'::jsonb),
('ramadan-eid','Ramadan & Eid','Cadeaus en printables voor Ramadan en Eid','Ramadan en Eid','warm','#b8862f','#1d3b4f','nl',true,'["Cadeaus","Decoratie","Eten","Kaarten","Printables","Verpakking"]'::jsonb),
('groenhoek','Groenhoek','Kamerplanten die blijven leven','Planten','warm','#4f8a3c','#22301c','nl',true,'["Digitaal","Planten","Potten","Verzorging"]'::jsonb),
('koffiekraal','Koffiekraal','Versgebrande bonen uit kleine branderijen','Koffie','bold','#6b3e26','#1a1210','nl',true,'["Accessoires","Bonen","Digitaal","Gereedschap"]'::jsonb),
('kleinkunst','Kleinkunst','Speelgoed en knutselpakketten voor kleine handjes','Kinderspeelgoed','bold','#e0457b','#2b1f3a','nl',true,'["Knutselen","Printables","Speelgoed","Spellen"]'::jsonb),
('fietsfix','Fietsfix','Onderdelen en accessoires voor elke fietser','Fietsaccessoires','modern','#2f6fd1','#121c2e','nl',true,'["Accessoires","Digitaal","Kleding","Onderhoud","Sloten","Tassen","Verlichting"]'::jsonb),
('zeepzolder','Zeepzolder','Handgemaakte zeep en natuurlijke verzorging','Natuurlijke verzorging','minimal','#9a7bb5','#2a2233','nl',true,'["Accessoires","Bad","Cadeaus","Digitaal","Haar","Verzorging","Zeep"]'::jsonb),
('boekenbaai','Boekenbaai','Tweedehands boeken met een verhaal','Tweedehands boeken','warm','#a4502f','#2a1a12','nl',true,'["Accessoires","Digitaal","Pakketten"]'::jsonb),
('sportsprong','Sportsprong','Thuis fit met slimme sportspullen','Thuis sporten','bold','#18a37a','#0f2620','nl',true,'["Accessoires","Cardio","Digitaal","Herstel","Kracht","Training","Yoga"]'::jsonb);
INSERT INTO public.products (shop_id,name,slug,description,price_cents,category,is_digital) SELECT s.id,v.name,v.slug,v.description,v.price,v.category,v.digital FROM (VALUES
('weekvonkje','Weekplanner A4 - printable','weekplanner-a4-printable','Overzichtelijke weekplanner om zelf te printen.',399,'Printables',true),
('weekvonkje','Maandplanner 2027','maandplanner-2027','Twaalf maanden plannen in één download.',599,'Printables',true),
('weekvonkje','Habit tracker','habit-tracker','Houd je gewoontes 30 dagen bij.',299,'Printables',true),
('weekvonkje','Gezinsplanner magneetbord','gezinsplanner-magneetbord','Planbord voor de koelkast met stift.',1995,'Planners',false),
('weekvonkje','Bureau-notitieblok','bureau-notitieblok','50 vellen weekoverzicht, A5.',895,'Planners',false),
('weekvonkje','Budgetplanner','budgetplanner','Huishoudbudget per maand bijhouden.',499,'Printables',true),
('weekvonkje','Maaltijdplanner + boodschappenlijst','maaltijdplanner-boodschappenlijst','Plan je week aan eten in 10 minuten.',349,'Printables',true),
('weekvonkje','Stickervel planner','stickervel-planner','120 functionele stickers.',695,'Accessoires',false),
('kastkompas','Stapelbare opbergbakken (set van 4)','stapelbare-opbergbakken-set-van-4','Transparant, voor koelkast en voorraadkast.',2495,'Opbergen',false),
('kastkompas','Ladeverdelers bamboe','ladeverdelers-bamboe','Verstelbaar, voor elke lade.',1895,'Opbergen',false),
('kastkompas','Kledinghangers fluweel (20 st.)','kledinghangers-fluweel-20-st','Dun en antislip.',1695,'Kledingkast',false),
('kastkompas','Labelset voorraadpotten','labelset-voorraadpotten','60 waterbestendige etiketten.',795,'Labels',false),
('kastkompas','Opruimplan 30 dagen (pdf)','opruimplan-30-dagen-pdf','Elke dag één klein opruimklusje.',499,'Digitaal',true),
('kastkompas','Vacuümzakken (6 st.)','vacuumzakken-6-st','Bespaar ruimte voor seizoenskleding.',1495,'Kledingkast',false),
('kastkompas','Schoenenrek uitschuifbaar','schoenenrek-uitschuifbaar','Tot 12 paar schoenen.',2995,'Gang',false),
('kastkompas','Kruidenrek draaibaar','kruidenrek-draaibaar','Voor 16 potjes.',2195,'Keuken',false),
('ramadan-eid','Ramadan adventskalender','ramadan-adventskalender','30 vakjes om zelf te vullen.',2495,'Decoratie',false),
('ramadan-eid','Eid Mubarak kaarten (10 st.)','eid-mubarak-kaarten-10-st','Goudfolie wenskaarten.',995,'Kaarten',false),
('ramadan-eid','Ramadan kinderplanner (pdf)','ramadan-kinderplanner-pdf','Goede daden en gebeden bijhouden.',399,'Printables',true),
('ramadan-eid','Lantaarn LED','lantaarn-led','Warm licht voor iftar.',1995,'Decoratie',false),
('ramadan-eid','Dadels cadeaudoos','dadels-cadeaudoos','Medjool dadels, 500 g.',1495,'Eten',false),
('ramadan-eid','Eid cadeauzakjes (12 st.)','eid-cadeauzakjes-12-st','Voor snoep en kleine cadeautjes.',795,'Verpakking',false),
('ramadan-eid','Iftar tafelset printables','iftar-tafelset-printables','Placemats en naamkaartjes.',449,'Printables',true),
('ramadan-eid','Gebedskleed reiseditie','gebedskleed-reiseditie','Licht en opvouwbaar.',2495,'Cadeaus',false),
('groenhoek','Monstera deliciosa','monstera-deliciosa','Pot 17 cm, ca. 60 cm hoog.',2495,'Planten',false),
('groenhoek','Sansevieria','sansevieria','Vrijwel onverwoestbaar.',1495,'Planten',false),
('groenhoek','Plantenvoeding bio','plantenvoeding-bio','500 ml, voor alle kamerplanten.',695,'Verzorging',false),
('groenhoek','Keramische pot terracotta','keramische-pot-terracotta','Ø 18 cm met schotel.',1295,'Potten',false),
('groenhoek','Gieter messing','gieter-messing','1 liter, lange tuit.',2195,'Verzorging',false),
('groenhoek','Hangpot macramé','hangpot-macrame','Handgemaakt.',1195,'Potten',false),
('groenhoek','Verzorgingsgids (pdf)','verzorgingsgids-pdf','Seizoensgids voor 40 planten.',399,'Digitaal',true),
('groenhoek','Stekjesset (3 st.)','stekjesset-3-st','Pothos, philodendron en tradescantia.',1695,'Planten',false),
('koffiekraal','Ethiopië Yirgacheffe 250 g','ethiopie-yirgacheffe-250-g','Bloemig en fruitig.',1095,'Bonen',false),
('koffiekraal','Colombia Huila 250 g','colombia-huila-250-g','Karamel en rood fruit.',995,'Bonen',false),
('koffiekraal','Huisblend espresso 1 kg','huisblend-espresso-1-kg','Vol en chocoladeachtig.',2995,'Bonen',false),
('koffiekraal','Handmolen keramisch','handmolen-keramisch','Instelbare maalgraad.',3995,'Gereedschap',false),
('koffiekraal','V60 dripper','v60-dripper','Inclusief 40 filters.',1995,'Gereedschap',false),
('koffiekraal','Koffieproefset (4 x 100 g)','koffieproefset-4-x-100-g','Ontdek je smaak.',1795,'Bonen',false),
('koffiekraal','Thermosbeker 350 ml','thermosbeker-350-ml','Lekvrij.',1895,'Accessoires',false),
('koffiekraal','Brouwgids (pdf)','brouwgids-pdf','Recepten voor filter en espresso.',299,'Digitaal',true),
('kleinkunst','Houten regenboog','houten-regenboog','12 bogen, natuurlijke verf.',2995,'Speelgoed',false),
('kleinkunst','Knutseldoos dieren','knutseldoos-dieren','Alles voor 6 knutselwerkjes.',1995,'Knutselen',false),
('kleinkunst','Kleurplaten bundel (pdf)','kleurplaten-bundel-pdf','50 kleurplaten om te printen.',349,'Printables',true),
('kleinkunst','Vingerverf set','vingerverf-set','6 kleuren, veilig.',1295,'Knutselen',false),
('kleinkunst','Memory spel Nederland','memory-spel-nederland','36 kaartjes.',995,'Spellen',false),
('kleinkunst','Puzzel 48 stukjes','puzzel-48-stukjes','Boerderij.',1195,'Spellen',false),
('kleinkunst','Klei set','klei-set','8 kleuren met vormpjes.',1495,'Knutselen',false),
('kleinkunst','Beloningskaart (pdf)','beloningskaart-pdf','Stickerkaart voor routines.',249,'Printables',true),
('fietsfix','LED fietsverlichting set','led-fietsverlichting-set','USB oplaadbaar.',2495,'Verlichting',false),
('fietsfix','Fietsslot ART-2','fietsslot-art-2','Kettingslot 90 cm.',3995,'Sloten',false),
('fietsfix','Bandenplaksetje','bandenplaksetje','Compact voor onderweg.',595,'Onderhoud',false),
('fietsfix','Fietstas waterdicht','fietstas-waterdicht','20 liter.',4495,'Tassen',false),
('fietsfix','Kettingolie','kettingolie','100 ml.',795,'Onderhoud',false),
('fietsfix','Telefoonhouder stuur','telefoonhouder-stuur','Draaibaar.',1695,'Accessoires',false),
('fietsfix','Regenponcho','regenponcho','Opvouwbaar.',1495,'Kleding',false),
('fietsfix','Onderhoudschecklist (pdf)','onderhoudschecklist-pdf','Seizoensonderhoud stap voor stap.',199,'Digitaal',true),
('zeepzolder','Lavendelzeep','lavendelzeep','Koudgeroerd, 100 g.',695,'Zeep',false),
('zeepzolder','Shampoobar rozemarijn','shampoobar-rozemarijn','Zonder plastic.',995,'Haar',false),
('zeepzolder','Lippenbalsem honing','lippenbalsem-honing','Bijenwas en sheaboter.',495,'Verzorging',false),
('zeepzolder','Bodybutter cacao','bodybutter-cacao','200 ml.',1495,'Verzorging',false),
('zeepzolder','Zeepschaal hout','zeepschaal-hout','Laat zeep drogen.',695,'Accessoires',false),
('zeepzolder','Badzout eucalyptus','badzout-eucalyptus','500 g.',895,'Bad',false),
('zeepzolder','Cadeauset ontspanning','cadeauset-ontspanning','Zeep, badzout en balsem.',2295,'Cadeaus',false),
('zeepzolder','Zeep maken workshop (pdf)','zeep-maken-workshop-pdf','Recepten en uitleg.',599,'Digitaal',true),
('boekenbaai','Verrassingspakket roman (3 boeken)','verrassingspakket-roman-3-boeken','Gekozen door ons team.',1495,'Pakketten',false),
('boekenbaai','Klassiekers pakket','klassiekers-pakket','5 Nederlandse klassiekers.',2495,'Pakketten',false),
('boekenbaai','Boekenlegger leer','boekenlegger-leer','Handgemaakt.',795,'Accessoires',false),
('boekenbaai','Leeslampje clip','leeslampje-clip','Oplaadbaar.',1495,'Accessoires',false),
('boekenbaai','Kinderboeken pakket (5)','kinderboeken-pakket-5','Voor 4 tot 8 jaar.',1695,'Pakketten',false),
('boekenbaai','Leesdagboek (pdf)','leesdagboek-pdf','Houd je boeken bij.',299,'Digitaal',true),
('boekenbaai','Boekentas katoen','boekentas-katoen','Stevige tote.',995,'Accessoires',false),
('boekenbaai','Poëzie bundel selectie','poezie-bundel-selectie','Drie bundels.',1295,'Pakketten',false),
('sportsprong','Weerstandsbanden set','weerstandsbanden-set','5 sterktes.',1995,'Training',false),
('sportsprong','Yogamat 6 mm','yogamat-6-mm','Antislip.',2495,'Yoga',false),
('sportsprong','Springtouw met teller','springtouw-met-teller','Digitaal.',1495,'Cardio',false),
('sportsprong','Kettlebell 8 kg','kettlebell-8-kg','Gietijzer.',3495,'Kracht',false),
('sportsprong','Foam roller','foam-roller','Voor herstel.',1795,'Herstel',false),
('sportsprong','4 weken schema (pdf)','4-weken-schema-pdf','Thuis trainen zonder apparaten.',499,'Digitaal',true),
('sportsprong','Bidon 750 ml','bidon-750-ml','BPA-vrij.',995,'Accessoires',false),
('sportsprong','Push-up handvatten','push-up-handvatten','Draaibaar.',1295,'Kracht',false)) AS v(shop_slug,name,slug,description,price,category,digital) JOIN public.shops s ON s.slug=v.shop_slug;

INSERT INTO public.pages (shop_id, slug, title, body)
SELECT id, 'over-ons', 'Over ons', 'Welkom bij ' || name || '. ' || COALESCE(slogan, '') FROM public.shops;