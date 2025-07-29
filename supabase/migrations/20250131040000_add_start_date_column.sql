-- Add missing start_date column to applications table
-- This fixes the error: "column 'start_date' of relation 'applications' does not exist"
-- Date: January 31, 2025

BEGIN;

-- Check if the column already exists before adding it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'applications' 
        AND column_name = 'start_date'
        AND table_schema = 'public'
    ) THEN
        -- Add the start_date column
        ALTER TABLE public.applications 
        ADD COLUMN start_date TIMESTAMPTZ;
        
        RAISE NOTICE 'Added start_date column to applications table';
    ELSE
        RAISE NOTICE 'start_date column already exists in applications table';
    END IF;
END $$;

-- Add a comment to document the column purpose
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates';

COMMIT;