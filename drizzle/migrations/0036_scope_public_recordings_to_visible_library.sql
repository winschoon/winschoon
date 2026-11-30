ALTER POLICY "Free original read-along content"
ON public.library_recordings
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.library_products AS book
    WHERE book.id = library_recordings.product_id
      AND (book.product_type LIKE 'Digita%' OR book.product_type = 'E-books & gidsen' OR book.product_type LIKE 'Online cursus%')
      AND book.original_price >= 0
      AND length(book.handle) > 0
  )
);