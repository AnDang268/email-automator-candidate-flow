-- Simple test to check RPC without full complexity
-- Run this step by step to isolate the issue

-- Test 1: Check if any modules have 3+ level permissions
SELECT
    'Test 1: Modules with granular structure' as test,
    p1.code as module_code,
    p1.path as module_path,
    COUNT(p2.id) as granular_perms_count
FROM permissions p1
LEFT JOIN permissions p2 ON
    p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.path
HAVING COUNT(p2.id) > 0
ORDER BY p1.code;

-- Test 2: Check the email_automation.scheduled structure
SELECT
    'Test 2: Email automation scheduled permissions' as test,
    code,
    name,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    is_active
FROM permissions
WHERE path LIKE 'email_automation.scheduled%'
ORDER BY path;

-- Test 3: Try to call the RPC function and catch any errors
DO $$
DECLARE
    result JSONB;
    error_msg TEXT;
BEGIN
    BEGIN
        SELECT get_permission_structure() INTO result;
        RAISE NOTICE '✅ RPC call succeeded';
        RAISE NOTICE 'Result keys: %', jsonb_object_keys(result);
        RAISE NOTICE 'Full result: %', result::text;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_msg = MESSAGE_TEXT;
        RAISE NOTICE '❌ RPC call failed: %', error_msg;
        RAISE NOTICE 'Error detail: %', SQLERRM;
        RAISE NOTICE 'Error state: %', SQLSTATE;
    END;
END $$;

-- Test 4: Check if function exists and its definition
SELECT
    'Test 4: Function info' as test,
    proname as function_name,
    prosrc as source_code_length,
    provolatile,
    prosecdef as is_security_definer
FROM pg_proc
WHERE proname = 'get_permission_structure';
