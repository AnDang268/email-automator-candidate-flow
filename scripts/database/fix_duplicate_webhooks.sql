-- Fix duplicate webhook entries in webhook_config table
-- This script removes duplicate entries and keeps only the most recent one

BEGIN;

-- First, let's see what duplicates we have
DO $$
DECLARE
    duplicate_count INT;
BEGIN
    SELECT COUNT(*) - COUNT(DISTINCT name) INTO duplicate_count
    FROM public.webhook_config;
    
    RAISE NOTICE 'Found % duplicate webhook entries', duplicate_count;
END $$;

-- Remove duplicates, keeping the most recent entry for each name
DELETE FROM public.webhook_config
WHERE id NOT IN (
    SELECT DISTINCT ON (name) id
    FROM public.webhook_config
    ORDER BY name, updated_at DESC, created_at DESC
);

-- Verify no duplicates remain
DO $$
DECLARE
    remaining_duplicates INT;
    total_webhooks INT;
BEGIN
    SELECT COUNT(*) INTO total_webhooks FROM public.webhook_config;
    SELECT COUNT(*) - COUNT(DISTINCT name) INTO remaining_duplicates FROM public.webhook_config;
    
    RAISE NOTICE 'After cleanup: % total webhooks, % duplicates remaining', total_webhooks, remaining_duplicates;
    
    IF remaining_duplicates > 0 THEN
        RAISE EXCEPTION 'Cleanup failed: % duplicates still remain', remaining_duplicates;
    END IF;
    
    RAISE NOTICE 'Duplicate cleanup completed successfully';
END $$;

COMMIT;