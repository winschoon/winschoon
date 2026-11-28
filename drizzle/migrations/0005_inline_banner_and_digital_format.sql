ALTER TABLE public.shops ADD COLUMN banner_url text;
ALTER TABLE public.products ADD COLUMN digital_format text NOT NULL DEFAULT 'pdf';