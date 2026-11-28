COMMENT ON COLUMN public.products.download_url IS 'DEPRECATED: replaced by public.product_files.url (owner-only)';
CREATE TABLE public.product_files (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_files_shop_idx ON public.product_files (shop_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_files TO authenticated;
GRANT ALL ON public.product_files TO service_role;
ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads files" ON public.product_files FOR SELECT TO authenticated USING (public.is_shop_owner(shop_id));
CREATE POLICY "Owner inserts files" ON public.product_files FOR INSERT TO authenticated WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner updates files" ON public.product_files FOR UPDATE TO authenticated USING (public.is_shop_owner(shop_id)) WITH CHECK (public.is_shop_owner(shop_id));
CREATE POLICY "Owner deletes files" ON public.product_files FOR DELETE TO authenticated USING (public.is_shop_owner(shop_id));