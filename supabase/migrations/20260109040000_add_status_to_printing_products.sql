
-- Add status column to printing_products
-- Default value is 'pending'
-- Allowed values: 'pending', 'printed'

ALTER TABLE public.printing_products 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- Optional: Add index for faster filtering
CREATE INDEX IF NOT EXISTS idx_printing_products_status ON public.printing_products(status);
