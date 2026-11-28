CREATE TABLE public.library_products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL, handle text NOT NULL UNIQUE, description text NOT NULL DEFAULT '', product_type text NOT NULL, image text, original_price numeric(12,2) NOT NULL DEFAULT 0 CHECK (original_price >= 0), language text NOT NULL DEFAULT 'nl', reading_content text NOT NULL DEFAULT '', source_id text NOT NULL UNIQUE, synced_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.library_products TO anon, authenticated;
GRANT ALL ON public.library_products TO service_role;
ALTER TABLE public.library_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public shared library" ON public.library_products FOR SELECT TO anon, authenticated USING (true);
ALTER TABLE public.products ADD COLUMN reading_content text NOT NULL DEFAULT '';