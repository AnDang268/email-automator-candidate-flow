-- ===========================================================================
-- DEBUG: Check Super Admin Permissions
-- ===========================================================================
-- This script verifies what permissions super_admin actually has
-- ===========================================================================

\echo '=========================================='
\echo 'SUPER ADMIN PERMISSION AUDIT'
\echo '=========================================='
\echo ''

-- 1. Check if super_admin role exists
\echo '=== 1. Super Admin Role Check ==='
SELECT
    id,
    code,
    name,
    description,
    created_at
FROM roles
WHERE code = 'super_admin';

\echo ''

-- 2. Count total permissions in system
\echo '=== 2. Total Permissions in System ==='
SELECT
    COUNT(*) as total_permissions,
    COUNT(*) FILTER (WHERE is_active = true) as active_permissions,
    COUNT(*) FILTER (WHERE path LIKE 'email_automation%') as email_auto_permissions
FROM permissions;

\echo ''

-- 3. Count permissions granted to super_admin
\echo '=== 3. Permissions Granted to Super Admin ==='
SELECT
    COUNT(*) as granted_permissions,
    COUNT(*) FILTER (WHERE p.path LIKE 'email_automation%') as email_auto_granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';

\echo ''

-- 4. List ALL permissions (should have)
\echo '=== 4. ALL Active Permissions (Super Admin Should Have All) ==='
SELECT
    path,
    name,
    module,
    level,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM role_permissions rp
            JOIN roles r ON r.id = rp.role_id
            WHERE r.code = 'super_admin'
            AND rp.permission_id = permissions.id
        ) THEN '✅ HAS'
        ELSE '❌ MISSING'
    END as status
FROM permissions
WHERE is_active = true
ORDER BY path;

\echo ''

-- 5. Missing permissions for super_admin
\echo '=== 5. MISSING Permissions for Super Admin ==='
SELECT
    p.path,
    p.name,
    p.module
FROM permissions p
WHERE p.is_active = true
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = 'super_admin'
    AND rp.permission_id = p.id
)
ORDER BY p.path;

\echo ''

-- 6. Email automation permissions specifically
\echo '=== 6. Email Automation Permissions Detail ==='
SELECT
    p.path,
    p.name,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM role_permissions rp
            JOIN roles r ON r.id = rp.role_id
            WHERE r.code = 'super_admin'
            AND rp.permission_id = p.id
        ) THEN '✅ GRANTED'
        ELSE '❌ NOT GRANTED'
    END as status
FROM permissions p
WHERE p.path LIKE 'email_automation%'
AND p.is_active = true
ORDER BY p.path;

\echo ''

-- 7. Get permission structure for super_admin (via RPC)
\echo '=== 7. Permission Structure (RPC Call) ==='
SELECT get_permission_structure();

\echo ''

-- 8. Get super_admin permissions (via RPC)
\echo '=== 8. Super Admin Permissions (RPC get_role_permissions_relational) ==='
SELECT get_role_permissions_relational('super_admin');

\echo ''
\echo '=========================================='
\echo 'AUDIT COMPLETE'
\echo '=========================================='
\echo ''
\echo 'ACTION ITEMS:'
\echo '1. Check "MISSING Permissions" section'
\echo '2. If any missing, run: grant_all_permissions_to_super_admin.sql'
\echo '3. Verify permission structure loads correctly'
\echo '4. Test UI with super_admin account'
