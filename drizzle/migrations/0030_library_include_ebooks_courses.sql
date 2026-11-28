DROP POLICY IF EXISTS "Public shared library" ON public.library_products;
CREATE POLICY "Public shared library" ON public.library_products FOR SELECT TO anon, authenticated
USING ((product_type LIKE 'Digita%' OR product_type = 'E-books & gidsen' OR product_type LIKE 'Online cursus%') AND original_price >= 0 AND length(handle) > 0);