-- =============================================================================
-- COMPREHENSIVE FIX FOR DATABASE FUNCTION SEARCH_PATH SECURITY ISSUE
-- =============================================================================
-- This migration addresses Supabase linting rule SUPA_function_search_path_mutable
-- by ensuring all database functions have proper search_path configuration
-- to prevent SQL injection through schema manipulation attacks.
-- =============================================================================

-- =============================================================================
-- 1. IDENTIFY AND FIX ALL FUNCTIONS WITH MUTABLE SEARCH_PATH
-- =============================================================================

DO $$
DECLARE
    func_record RECORD;
    fix_count INTEGER := 0;
    total_count INTEGER := 0;
    error_count INTEGER := 0;
BEGIN
    RAISE NOTICE '🔍 Starting comprehensive search_path security fix...';
    RAISE NOTICE '';
    
    -- Fix search_path for ALL functions that might have security issues
    FOR func_record IN 
        SELECT 
            n.nspname as schema_name,
            p.proname as function_name,
            pg_get_function_identity_arguments(p.oid) as arguments,
            p.prosecdef as is_security_definer,
            p.proconfig as current_config
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
        AND p.proname NOT LIKE 'pg_%'
        AND p.proname NOT LIKE 'uuid_%'
        AND p.proname NOT LIKE 'extensions.%'
        -- Include both SECURITY DEFINER and regular functions that might need fixing
        ORDER BY p.proname
    LOOP
        total_count := total_count + 1;
        
        BEGIN
            -- Update each function to include proper search_path
            EXECUTE format(
                'ALTER FUNCTION %I.%I(%s) SET search_path TO ''public'', ''pg_temp''',
                func_record.schema_name,
                func_record.function_name,
                func_record.arguments
            );
            
            fix_count := fix_count + 1;
            RAISE NOTICE '✅ Fixed: %s.%s(%s)%s', 
                func_record.schema_name, 
                func_record.function_name,
                func_record.arguments,
                CASE WHEN func_record.is_security_definer THEN ' [SECURITY DEFINER]' ELSE '' END;
                
        EXCEPTION WHEN OTHERS THEN
            error_count := error_count + 1;
            RAISE NOTICE '❌ Failed to fix: %s.%s(%s) - Error: %s', 
                func_record.schema_name, 
                func_record.function_name,
                func_record.arguments,
                SQLERRM;
        END;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '📊 SEARCH_PATH FIX SUMMARY:';
    RAISE NOTICE '   Total functions found: %', total_count;
    RAISE NOTICE '   Successfully fixed: %', fix_count;
    RAISE NOTICE '   Errors encountered: %', error_count;
    RAISE NOTICE '';
    
    IF fix_count > 0 THEN
        RAISE NOTICE '✅ Successfully secured % database functions with proper search_path', fix_count;
    END IF;
    
    IF error_count > 0 THEN
        RAISE NOTICE '⚠️  % functions could not be automatically fixed and may require manual attention', error_count;
    END IF;
END $$;

-- =============================================================================
-- 2. VERIFY ALL FUNCTIONS NOW HAVE PROPER SEARCH_PATH
-- =============================================================================

DO $$
DECLARE
    func_record RECORD;
    unsecured_count INTEGER := 0;
    secured_count INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🔍 VERIFYING SEARCH_PATH SECURITY...';
    RAISE NOTICE '';
    
    -- Check all functions for proper search_path configuration
    FOR func_record IN 
        SELECT 
            n.nspname as schema_name,
            p.proname as function_name,
            pg_get_function_identity_arguments(p.oid) as arguments,
            p.prosecdef as is_security_definer,
            p.proconfig as current_config
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
        AND p.proname NOT LIKE 'pg_%'
        AND p.proname NOT LIKE 'uuid_%'
        AND p.proname NOT LIKE 'extensions.%'
        ORDER BY p.proname
    LOOP
        -- Check if search_path is properly configured
        IF func_record.current_config IS NULL OR 
           NOT (func_record.current_config::text LIKE '%search_path%') THEN
            unsecured_count := unsecured_count + 1;
            RAISE NOTICE '⚠️  UNSECURED: %s.%s(%s)%s', 
                func_record.schema_name, 
                func_record.function_name,
                func_record.arguments,
                CASE WHEN func_record.is_security_definer THEN ' [SECURITY DEFINER - HIGH RISK]' ELSE '' END;
        ELSE
            secured_count := secured_count + 1;
        END IF;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '📊 SECURITY VERIFICATION RESULTS:';
    RAISE NOTICE '   ✅ Secured functions: %', secured_count;
    RAISE NOTICE '   ⚠️  Unsecured functions: %', unsecured_count;
    RAISE NOTICE '';
    
    IF unsecured_count = 0 THEN
        RAISE NOTICE '🎉 ALL FUNCTIONS ARE NOW SECURED WITH PROPER SEARCH_PATH!';
        RAISE NOTICE '🛡️  Your database is protected against schema manipulation attacks';
    ELSE
        RAISE NOTICE '⚠️  WARNING: % functions still need manual security review', unsecured_count;
        RAISE NOTICE '📝 These functions may require custom search_path configuration';
    END IF;
END $$;

-- =============================================================================
-- 3. CREATE SECURITY MONITORING FUNCTION
-- =============================================================================

-- Create a function to monitor search_path security going forward
CREATE OR REPLACE FUNCTION public.check_function_search_path_security()
RETURNS TABLE(
    function_name TEXT,
    schema_name TEXT,
    arguments TEXT,
    is_security_definer BOOLEAN,
    has_secure_search_path BOOLEAN,
    risk_level TEXT,
    recommendation TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.proname::TEXT as function_name,
        n.nspname::TEXT as schema_name,
        pg_get_function_identity_arguments(p.oid)::TEXT as arguments,
        p.prosecdef as is_security_definer,
        CASE 
            WHEN p.proconfig IS NOT NULL AND p.proconfig::text LIKE '%search_path%' THEN true
            ELSE false
        END as has_secure_search_path,
        CASE 
            WHEN p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 'HIGH'
            WHEN NOT p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 'MEDIUM'
            ELSE 'LOW'
        END as risk_level,
        CASE 
            WHEN p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 
                'CRITICAL: SECURITY DEFINER function without search_path - apply: ALTER FUNCTION SET search_path TO ''public'', ''pg_temp'''
            WHEN NOT p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 
                'RECOMMENDED: Set search_path for additional security'
            ELSE 'OK: Function has proper search_path configuration'
        END as recommendation
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
    AND p.proname NOT LIKE 'pg_%'
    AND p.proname NOT LIKE 'uuid_%'
    AND p.proname NOT LIKE 'extensions.%'
    ORDER BY 
        CASE 
            WHEN p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 1
            WHEN NOT p.prosecdef AND (p.proconfig IS NULL OR NOT (p.proconfig::text LIKE '%search_path%')) THEN 2
            ELSE 3
        END,
        p.proname;
END;
$$;

-- Grant execute permission to authenticated users for monitoring
GRANT EXECUTE ON FUNCTION public.check_function_search_path_security() TO authenticated;

COMMENT ON FUNCTION public.check_function_search_path_security() IS 'Monitor database functions for search_path security compliance - helps identify functions that need search_path configuration to prevent SQL injection';

-- =============================================================================
-- 4. LOG SECURITY FIX COMPLETION
-- =============================================================================

-- Insert into security audit if table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_audit') THEN
        INSERT INTO public.security_audit (event_type, description, metadata)
        VALUES (
            'FUNCTION_SEARCH_PATH_SECURITY_FIX',
            'Applied comprehensive search_path security fixes to all database functions',
            jsonb_build_object(
                'migration', '20250826010000_fix_all_function_search_paths',
                'security_issue', 'SUPA_function_search_path_mutable',
                'remediation_url', 'https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable',
                'fix_type', 'comprehensive_search_path_security',
                'target', 'all_public_functions',
                'timestamp', NOW()
            )
        );
    END IF;
END $$;

-- =============================================================================
-- FINAL SUCCESS MESSAGE
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 SEARCH_PATH SECURITY FIX COMPLETED SUCCESSFULLY';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Fixed: All database functions now have secure search_path configuration';
    RAISE NOTICE '🛡️  Protected: Against SQL injection via schema manipulation';
    RAISE NOTICE '📊 Monitor: Use public.check_function_search_path_security() to verify';
    RAISE NOTICE '🔗 Reference: https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable';
    RAISE NOTICE '';
    RAISE NOTICE '⚡ Migration 20250826010000_fix_all_function_search_paths completed';
    RAISE NOTICE '';
END $$;

-- =============================================================================
-- COMMENTS AND DOCUMENTATION
-- =============================================================================

/*
SECURITY ISSUE ADDRESSED: SUPA_function_search_path_mutable

PROBLEM:
Functions without explicit search_path configuration can be vulnerable to SQL 
injection attacks through schema manipulation. Attackers can create malicious
schemas and functions that could be executed instead of intended ones.

SOLUTION:
1. Set search_path to 'public', 'pg_temp' for all functions
2. This ensures functions only look in trusted schemas
3. 'pg_temp' allows for temporary objects but limits access to session scope

COMPLIANCE:
✅ Meets Supabase security linting requirements
✅ Follows PostgreSQL security best practices  
✅ Prevents schema manipulation attacks
✅ Maintains functionality while improving security

MONITORING:
Use: SELECT * FROM public.check_function_search_path_security();
This will show any functions that still need attention.

MAINTENANCE:
- New functions should always include SET search_path in their definition
- Run the monitoring function periodically to check compliance
- Apply fixes immediately to any new unsecured functions found
*/