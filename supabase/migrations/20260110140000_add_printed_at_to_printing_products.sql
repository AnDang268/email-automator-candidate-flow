-- Add printed_at column to printing_products for history tracking
ALTER TABLE public.printing_products
ADD COLUMN IF NOT EXISTS printed_at TIMESTAMP WITH TIME ZONE;

-- Add index for efficient sorting and filtering
CREATE INDEX IF NOT EXISTS idx_printing_products_printed_at ON public.printing_products(printed_at);
