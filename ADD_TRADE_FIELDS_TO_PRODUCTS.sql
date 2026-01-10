-- Add General Trade fields to printing_products table
-- enabling proper "inheritance" from Mobile Scanner to Bulk Printing

ALTER TABLE public.printing_products
ADD COLUMN IF NOT EXISTS po_number TEXT,
ADD COLUMN IF NOT EXISTS packaging_spec TEXT,
ADD COLUMN IF NOT EXISTS weight TEXT,
ADD COLUMN IF NOT EXISTS serial_no TEXT;

-- Refresh schema cache if needed
NOTIFY pgrst, 'reload schema';
