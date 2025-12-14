-- Check if new RPC version was applied successfully

-- Query 1: Get function source code to verify it has the fix
SELECT 
    proname as function_name,
    prosrc as source_code
FROM pg_proc
WHERE proname = 'get_permission_structure';

-- Query 2: Check if it mentions the fix (should use || operator)
SELECT 
    proname,
    CASE 
        WHEN prosrc LIKE '%result || jsonb_build_object%' THEN 'NEW VERSION (uses ||)'
        WHEN prosrc LIKE '%jsonb_set(result, ARRAY[module_record.path]%' THEN 'OLD VERSION (uses jsonb_set - BUG)'
        ELSE 'UNKNOWN'
    END as version_check
FROM pg_proc
WHERE proname = 'get_permission_structure';

-- Query 3: Try calling with RAISE NOTICE to see logs
-- Run this in SQL Editor to see console logs
DO $$
DECLARE
    test_result JSONB;
BEGIN
    RAISE NOTICE '======================================';
    RAISE NOTICE 'Testing RPC with detailed logging...';
    RAISE NOTICE '======================================';
    
    SELECT get_permission_structure() INTO test_result;
    
    RAISE NOTICE '======================================';
    RAISE NOTICE 'Result: %', test_result;
    RAISE NOTICE 'Result type: %', jsonb_typeof(test_result);
    RAISE NOTICE 'Is empty: %', (test_result = '{}'::jsonb);
    RAISE NOTICE '======================================';
END $$;
