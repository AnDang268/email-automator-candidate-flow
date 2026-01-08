ALTER TABLE public.printing_products
ADD COLUMN IF NOT EXISTS print_qty INTEGER DEFAULT 0;
