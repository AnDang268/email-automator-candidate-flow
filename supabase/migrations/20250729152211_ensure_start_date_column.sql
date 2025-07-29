-- Migration: Ensure start_date column exists in applications table
-- Date: July 29, 2025 
-- Purpose: Fix missing start_date column issue

BEGIN;

-- Check if start_date column exists and add if missing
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
        
        RAISE NOTICE '✅ Added start_date column to applications table';
    ELSE
        RAISE NOTICE '✅ start_date column already exists in applications table';
    END IF;
END $$;

-- Add comment to document the column purpose
COMMENT ON COLUMN public.applications.start_date IS 'Expected start date for accepted candidates. Minimum 7 days from application acceptance date.';

COMMIT;