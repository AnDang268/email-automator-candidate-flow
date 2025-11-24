-- ===========================================================================
-- TEST RPC FUNCTION
-- ===========================================================================
-- Test if get_user_permissions_relational() is working correctly
-- ===========================================================================

-- 1. Test with super_admin role directly (without user_id)
SELECT
    'TEST 1: RPC for super_admin (by role)' as test_name,
    jsonb_pretty(get_role_permissions_relational('super_admin')) as permissions;

-- 2. Show what the RPC function should return for email_automation
SELECT
    'TEST 2: Expected email_automation structure' as test_name,
    jsonb_pretty(
        jsonb_build_object(
            'email_automation', jsonb_build_object(
                'worker', jsonb_build_object('view', true, 'edit', true),
                'scheduled', jsonb_build_object('view', true, 'add', true, 'edit', true, 'delete', true)
            )
        )
    ) as expected_structure;

-- 3. Check if RPC function exists and is accessible
SELECT
    'TEST 3: RPC Function Status' as test_name,
    proname as function_name,
    pronargs as num_args,
    prorettype::regtype as return_type,
    proacl as permissions
FROM pg_proc
WHERE proname = 'get_user_permissions_relational';

-- 4. Manual recreation of what RPC should do
SELECT
    'TEST 4: Manual query (what RPC does internally)' as test_name,
    r.code as role_code,
    p.path,
    p.code as perm_code,
    rp.granted
FROM permissions p
JOIN role_permissions rp ON p.id = rp.permission_id
JOIN roles r ON rp.role_id = r.id
WHERE r.code = 'super_admin'
  AND rp.granted = true
  AND p.path LIKE 'email_automation%'
ORDER BY p.path;

-- 5. Test if there's a user_permissions table that might override
SELECT
    'TEST 5: User-specific overrides' as test_name,
    COUNT(*) as override_count
FROM information_schema.tables
WHERE table_name = 'user_permissions';

-- 6. Check profiles table for role_code
SELECT
    'TEST 6: Sample user profile' as test_name,
    id,
    email,
    role_code,
    is_active
FROM profiles
WHERE role_code = 'super_admin'
LIMIT 1;
