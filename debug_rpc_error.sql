-- Debug script to identify RPC error
-- Run this to see what's causing the 400 error

-- Step 1: Check if function exists
SELECT
    'Function exists' as check_name,
    COUNT(*) as count,
    CASE WHEN COUNT(*) > 0 THEN '✅ OK' ELSE '❌ MISSING' END as status
FROM pg_proc
WHERE proname = 'get_permission_structure';

-- Step 2: Check permissions with 3+ levels (what RPC should return)
SELECT
    'Modules with 3+ level permissions' as check_name,
    COUNT(DISTINCT p1.code) as module_count
FROM permissions p1
WHERE p1.level = 0
AND p1.is_active = true
AND EXISTS (
    SELECT 1 FROM permissions p2
    WHERE p2.path LIKE p1.path || '.%.%'
    AND p2.is_active = true
);

-- Step 3: Show which modules have 3+ levels
SELECT
    p1.code as module,
    p1.path,
    COUNT(*) as permission_count,
    jsonb_agg(DISTINCT p2.path ORDER BY p2.path) as sample_paths
FROM permissions p1
JOIN permissions p2 ON p2.path LIKE p1.path || '.%.%' AND p2.is_active = true
WHERE p1.level = 0
AND p1.is_active = true
GROUP BY p1.code, p1.path
ORDER BY p1.code;

-- Step 4: Test simpler version of RPC logic
DO $$
DECLARE
    module_record RECORD;
BEGIN
    RAISE NOTICE '=== Testing RPC Logic ===';

    FOR module_record IN
        SELECT DISTINCT
            p1.code,
            p1.name,
            p1.path
        FROM permissions p1
        WHERE p1.level = 0
        AND p1.is_active = true
        AND EXISTS (
            SELECT 1 FROM permissions p2
            WHERE p2.path LIKE p1.path || '.%.%'
            AND p2.is_active = true
        )
        ORDER BY p1.code
    LOOP
        RAISE NOTICE 'Module: % (path: %)', module_record.code, module_record.path;
    END LOOP;

    RAISE NOTICE '=== Test Complete ===';
END $$;

-- Step 5: Check for permissions with unusual structures
SELECT
    'Checking path structures' as check_name,
    path,
    level,
    array_length(string_to_array(path, '.'), 1) as path_depth,
    CASE
        WHEN array_length(string_to_array(path, '.'), 1) != level + 1
        THEN '⚠️ MISMATCH'
        ELSE '✅ OK'
    END as status
FROM permissions
WHERE is_active = true
AND (
    array_length(string_to_array(path, '.'), 1) != level + 1
    OR array_length(string_to_array(path, '.'), 1) IS NULL
)
ORDER BY path;
