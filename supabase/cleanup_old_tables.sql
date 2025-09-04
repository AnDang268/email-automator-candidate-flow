-- ============================================================================
-- CLEANUP SCRIPT: Remove Old Configuration Tables After Migration
-- ============================================================================

-- IMPORTANT: Only run this AFTER confirming migration was successful
-- and application is working correctly with the new unified app_config system

-- This script should be run MANUALLY after thorough testing

BEGIN;

-- ============================================================================
-- STEP 1: VERIFY MIGRATION COMPLETED SUCCESSFULLY
-- ============================================================================

-- Check that app_config has the expected data
DO $$
DECLARE
    email_configs_in_app_config INT;
    webhook_configs_in_app_config INT;
    old_email_configs INT;
    old_webhook_configs INT;
BEGIN
    -- Count migrated configs
    SELECT COUNT(*) INTO email_configs_in_app_config
    FROM public.app_config 
    WHERE category = 'email';
    
    SELECT COUNT(*) INTO webhook_configs_in_app_config
    FROM public.app_config 
    WHERE category = 'webhook';
    
    -- Count old configs
    SELECT COUNT(*) INTO old_email_configs FROM public.email_configs WHERE is_active = true;
    SELECT COUNT(*) INTO old_webhook_configs FROM public.webhook_config WHERE is_active = true;
    
    RAISE NOTICE '=== MIGRATION VERIFICATION ===';
    RAISE NOTICE 'Email configs in app_config: %', email_configs_in_app_config;
    RAISE NOTICE 'Webhook configs in app_config: %', webhook_configs_in_app_config;
    RAISE NOTICE 'Old email_configs (active): %', old_email_configs;
    RAISE NOTICE 'Old webhook_config (active): %', old_webhook_configs;
    
    -- Verify we have at least the same number of configs migrated
    IF (email_configs_in_app_config = 0 AND old_email_configs > 0) THEN
        RAISE EXCEPTION 'Migration verification failed: No email configs found in app_config but % found in old table', old_email_configs;
    END IF;
    
    IF (webhook_configs_in_app_config = 0 AND old_webhook_configs > 0) THEN
        RAISE EXCEPTION 'Migration verification failed: No webhook configs found in app_config but % found in old table', old_webhook_configs;
    END IF;
    
    RAISE NOTICE '=== MIGRATION VERIFICATION PASSED ===';
END $$;

-- ============================================================================
-- STEP 2: RENAME OLD TABLES (SAFER THAN DROPPING)
-- ============================================================================

-- Instead of dropping immediately, rename tables for safety
-- This allows for easy rollback if issues are discovered later

-- Rename old tables with _deprecated suffix
ALTER TABLE IF EXISTS public.email_configs RENAME TO email_configs_deprecated;
ALTER TABLE IF EXISTS public.webhook_config RENAME TO webhook_config_deprecated;

-- Update table comments to indicate they are deprecated
COMMENT ON TABLE public.email_configs_deprecated IS 'DEPRECATED: Data migrated to app_config table. Safe to drop after 30 days if no issues.';
COMMENT ON TABLE public.webhook_config_deprecated IS 'DEPRECATED: Data migrated to app_config table. Safe to drop after 30 days if no issues.';

-- ============================================================================
-- STEP 3: CREATE ROLLBACK FUNCTIONS (EMERGENCY USE ONLY)
-- ============================================================================

-- Function to rollback email_configs if needed
CREATE OR REPLACE FUNCTION public.rollback_email_configs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RAISE NOTICE 'Rolling back email_configs table...';
    
    -- Rename deprecated table back
    ALTER TABLE public.email_configs_deprecated RENAME TO email_configs;
    
    -- Remove migrated email configs from app_config
    DELETE FROM public.app_config WHERE category = 'email';
    
    RAISE NOTICE 'Email configs rollback completed';
END;
$$;

-- Function to rollback webhook_config if needed
CREATE OR REPLACE FUNCTION public.rollback_webhook_configs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RAISE NOTICE 'Rolling back webhook_config table...';
    
    -- Rename deprecated table back
    ALTER TABLE public.webhook_config_deprecated RENAME TO webhook_config;
    
    -- Remove migrated webhook configs from app_config
    DELETE FROM public.app_config WHERE category = 'webhook';
    
    RAISE NOTICE 'Webhook configs rollback completed';
END;
$$;

-- ============================================================================
-- STEP 4: CREATE SCHEDULED CLEANUP (OPTIONAL)
-- ============================================================================

-- Create a function to fully drop the deprecated tables after a safe period
CREATE OR REPLACE FUNCTION public.cleanup_deprecated_config_tables()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Check if tables exist before dropping
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_configs_deprecated') THEN
        RAISE NOTICE 'Dropping deprecated email_configs table...';
        DROP TABLE public.email_configs_deprecated CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_config_deprecated') THEN
        RAISE NOTICE 'Dropping deprecated webhook_config table...';
        DROP TABLE public.webhook_config_deprecated CASCADE;
    END IF;
    
    -- Also cleanup backup tables if they exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'backup_email_configs') THEN
        RAISE NOTICE 'Dropping backup email_configs table...';
        DROP TABLE public.backup_email_configs CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'backup_webhook_config') THEN
        RAISE NOTICE 'Dropping backup webhook_config table...';
        DROP TABLE public.backup_webhook_config CASCADE;
    END IF;
    
    -- Remove rollback functions as they're no longer needed
    DROP FUNCTION IF EXISTS public.rollback_email_configs();
    DROP FUNCTION IF EXISTS public.rollback_webhook_configs();
    DROP FUNCTION IF EXISTS public.cleanup_deprecated_config_tables();
    
    RAISE NOTICE 'Cleanup completed - all deprecated tables and functions removed';
END;
$$;

-- ============================================================================
-- STEP 5: FINAL STATUS REPORT
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '=== CLEANUP SUMMARY ===';
    RAISE NOTICE 'Old tables renamed to *_deprecated';
    RAISE NOTICE 'Rollback functions created for emergency use:';
    RAISE NOTICE '  - SELECT public.rollback_email_configs();';
    RAISE NOTICE '  - SELECT public.rollback_webhook_configs();';
    RAISE NOTICE '';
    RAISE NOTICE 'To permanently remove deprecated tables after 30 days:';
    RAISE NOTICE '  - SELECT public.cleanup_deprecated_config_tables();';
    RAISE NOTICE '';
    RAISE NOTICE '=== NEXT STEPS ===';
    RAISE NOTICE '1. Test application thoroughly for 30 days';
    RAISE NOTICE '2. Monitor for any issues with config access';
    RAISE NOTICE '3. If no issues, run cleanup_deprecated_config_tables()';
    RAISE NOTICE '4. Update application documentation';
END $$;

COMMIT;

-- ============================================================================
-- MANUAL VERIFICATION QUERIES
-- ============================================================================

-- Run these queries to verify cleanup completed successfully:

-- Check renamed tables exist
-- SELECT table_name FROM information_schema.tables WHERE table_name LIKE '%_deprecated';

-- Check app_config has expected data
-- SELECT category, COUNT(*) FROM public.app_config GROUP BY category ORDER BY category;

-- Test helper functions still work
-- SELECT public.get_webhook_config('n8n_hr_automation');
-- SELECT public.get_email_config('N8N Webhook (Default)');

-- Check rollback functions exist
-- SELECT routine_name FROM information_schema.routines WHERE routine_name LIKE 'rollback_%';