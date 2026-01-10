-- Add new columns to printing_products table
ALTER TABLE public.printing_products
ADD COLUMN IF NOT EXISTS production_date DATE,
ADD COLUMN IF NOT EXISTS vendor TEXT,
ADD COLUMN IF NOT EXISTS origin TEXT,
ADD COLUMN IF NOT EXISTS unit TEXT,
ADD COLUMN IF NOT EXISTS po_number TEXT,
ADD COLUMN IF NOT EXISTS packaging_spec TEXT,
ADD COLUMN IF NOT EXISTS weight TEXT,
ADD COLUMN IF NOT EXISTS serial_no TEXT;

-- Create index for performance if commonly filtered
CREATE INDEX IF NOT EXISTS idx_printing_products_po_number ON public.printing_products(po_number);
