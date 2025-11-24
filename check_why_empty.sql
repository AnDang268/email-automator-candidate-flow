-- ===========================================================================
-- DEBUG: Why are role_permissions empty?
-- ===========================================================================

-- CHECK 1: Do email_automation permissions exist in permissions table?
SELECT
    '🔍 CHECK 1: Permissions Table' as check_name,
    COUNT(*) as total_email_automation_perms
FROM permissions
WHERE code LIKE 'email_automation%';

-- If 0 → permissions not created, migration 20251123000002 failed
-- If >0 → permissions exist, continue to check 2

-- CHECK 2: List all email_automation permissions
SELECT
    '🔍 CHECK 2: List Permissions' as check_name,
    id,
    code,
    name,
    path,
    is_active
FROM permissions
WHERE code LIKE 'email_automation%'
ORDER BY code;

-- CHECK 3: Does super_admin role exist?
SELECT
    '🔍 CHECK 3: Super Admin Role' as check_name,
    id,
    code,
    name,
    is_active
FROM roles
WHERE code = 'super_admin';

-- CHECK 4: Any permissions granted to super_admin at all?
SELECT
    '🔍 CHECK 4: Total Permissions for Super Admin' as check_name,
    COUNT(*) as total_permissions
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin';

-- CHECK 5: What permissions DOES super_admin have?
SELECT
    '🔍 CHECK 5: Super Admin Has These Permissions' as check_name,
    p.code,
    p.path,
    rp.granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
ORDER BY p.code
LIMIT 20;
