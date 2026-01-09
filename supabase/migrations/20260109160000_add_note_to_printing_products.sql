-- Add note column to printing_products if it doesn't exist
ALTER TABLE public.printing_products
ADD COLUMN IF NOT EXISTS note TEXT;

-- Refresh schema cache (optional, but good practice if RLS policies depend on it)
NOTIFY pgrst, 'reload schema';
