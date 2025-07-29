-- Simple SQL to add start_date column
-- Can be executed directly in Supabase dashboard or via any PostgreSQL client

-- Add start_date column if it doesn't exist
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ;

-- Add comment for documentation
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates. Minimum 7 days from application acceptance date.';

-- Verify the column was created
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'applications' 
AND column_name = 'start_date';