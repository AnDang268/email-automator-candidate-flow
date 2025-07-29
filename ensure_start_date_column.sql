-- Ensure start_date column exists in applications table
-- Run this manually if the column doesn't exist

ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ;

-- Add comment for documentation
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates. Minimum 7 days from application acceptance date.';