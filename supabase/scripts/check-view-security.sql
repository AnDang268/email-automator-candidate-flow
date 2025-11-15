-- ============================================================================
-- Script: Check View Security and RLS Status
-- Purpose: Verify that all tables used by views have proper RLS enabled
-- Date: 2025-11-14
-- ============================================================================

-- 1. Check RLS status for all tables used by views
SELECT
    schemaname,
    tablename,
    CASE
        WHEN rowsecurity THEN '✅ RLS ENABLED'
        ELSE '❌ RLS DISABLED - SECURITY RISK!'
    END as rls_status
FROM pg_tables
WHERE tablename IN (
    'webhook_queue',
    'email_logs',
    'profiles',
    'contracts',
    'basic_assets',
    'app_config'
)
AND schemaname = 'public'
ORDER BY tablename;

-- 2. Check view security settings
SELECT
    schemaname,
    viewname,
    viewowner,
    CASE
        WHEN definition LIKE '%security_invoker=true%' THEN '✅ SECURITY INVOKER'
        ELSE '⚠️ Check manually'
    END as security_mode
FROM pg_views
WHERE viewname IN (
    'v_email_queue_status',
    'user_all_permissions',
    'contracts_expiring_soon',
    'assets_warranty_expiring',
    'ai_providers_config'
)
AND schemaname = 'public'
ORDER BY viewname;

-- 3. Test access: Query each view as authenticated user
-- Run these queries after migration to verify they work:
/*
SELECT COUNT(*) FROM v_email_queue_status;
SELECT COUNT(*) FROM user_all_permissions WHERE user_id = auth.uid();
SELECT COUNT(*) FROM contracts_expiring_soon;
SELECT COUNT(*) FROM assets_warranty_expiring;
SELECT COUNT(*) FROM ai_providers_config;
*/

-- 4. Check RLS policies exist
SELECT
    schemaname,
    tablename,
    policyname,
    CASE
        WHEN roles::text LIKE '%authenticated%' THEN '✅ Has authenticated access'
        ELSE '⚠️ Check policy'
    END as policy_status
FROM pg_policies
WHERE tablename IN (
    'webhook_queue',
    'email_logs',
    'profiles',
    'contracts',
    'basic_assets',
    'app_config'
)
AND schemaname = 'public'
ORDER BY tablename, policyname;
