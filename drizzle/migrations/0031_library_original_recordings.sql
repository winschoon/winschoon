ALTER TABLE public.library_products ADD COLUMN audio_url_nl text, ADD COLUMN audio_url_en text, ADD COLUMN audio_url_ps text;
CREATE TABLE public.library_recordings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 product_id uuid NOT NULL REFERENCES public.library_products(id) ON DELETE CASCADE,
 language text NOT NULL CHECK (language IN ('nl','en','ps')),
 page_url text NOT NULL,
 audio_url text,
 segments jsonb NOT NULL DEFAULT '[]'::jsonb,
 timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
 checked_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(product_id,language,page_url)
);
GRANT SELECT ON public.library_recordings TO anon, authenticated;
GRANT ALL ON public.library_recordings TO service_role;
ALTER TABLE public.library_recordings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Free original read-along content" ON public.library_recordings FOR SELECT TO anon, authenticated USING (true);