-- ============================================================================
-- VERIFY AND FIX: get_permission_structure() RPC
-- ============================================================================
-- This script verifies the RPC works and fixes if needed
-- ============================================================================

-- Test current RPC
DO $$
DECLARE
    result JSONB;
    module_count INT;
BEGIN
    RAISE NOTICE '🧪 Testing current get_permission_structure() RPC...';
    
    BEGIN
        SELECT get_permission_structure() INTO result;
        SELECT COUNT(*) INTO module_count FROM jsonb_object_keys(result);
        
        RAISE NOTICE '✅ RPC executed successfully';
        RAISE NOTICE '📊 Returned % modules', module_count;
        
        IF module_count > 0 THEN
            RAISE NOTICE '📋 Modules: %', (
                SELECT string_agg(key, ', ')
                FROM jsonb_object_keys(result) as key
            );
        ELSE
            RAISE WARNING '⚠️ RPC returned EMPTY object {}';
        END IF;
        
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING '❌ RPC failed: % %', SQLERRM, SQLSTATE;
    END;
END $$;

-- List modules that SHOULD be returned
WITH modules_with_3plus_levels AS (
    SELECT DISTINCT
        p1.code as module_code,
        p1.name as module_name,
        COUNT(DISTINCT p2.id) as perm_count
    FROM permissions p1
    LEFT JOIN permissions p2 ON (
        p2.path LIKE p1.path || '.%.%'
        AND p2.is_active = true
        AND array_length(string_to_array(p2.path, '.'), 1) >= 3
    )
    WHERE p1.level = 0
    AND p1.is_active = true
    GROUP BY p1.code, p1.name
    HAVING COUNT(DISTINCT p2.id) > 0
)
SELECT 
    '📦 Modules that should be in RPC output:' as info,
    string_agg(module_code, ', ' ORDER BY module_code) as modules
FROM modules_with_3plus_levels;

-- Check if RPC function exists and has correct signature
SELECT 
    '🔍 Function check' as info,
    proname as function_name,
    pg_get_functiondef(oid) LIKE '%company_wiki%' as mentions_wiki,
    pg_get_functiondef(oid) LIKE '%3+ levels%' as has_correct_logic
FROM pg_proc
WHERE proname = 'get_permission_structure';
