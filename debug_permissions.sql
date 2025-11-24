-- ===========================================================================
-- QUICK DEBUG: Check Email Automation Permissions
-- ===========================================================================
-- Run this query directly in Supabase SQL Editor to see results
-- ===========================================================================

-- 1. Check if email_automation permissions exist
SELECT
    '1. PERMISSIONS TABLE' as check_type,
    code,
    name,
    path,
    module
FROM permissions
WHERE code LIKE 'email_automation%'
ORDER BY code;

-- 2. Check super_admin JSONB permissions
SELECT
    '2. SUPER_ADMIN JSONB' as check_type,
    code,
    permissions->'email_automation' as email_automation_perms,
    permissions->'email_automation'->'worker' as worker_perms,
    permissions->'email_automation'->'scheduled' as scheduled_perms
FROM roles
WHERE code = 'super_admin';

-- 3. Check relational permissions for super_admin
SELECT
    '3. RELATIONAL PERMISSIONS' as check_type,
    r.code as role_code,
    p.code as permission_code,
    p.path as permission_path,
    rp.granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.code LIKE 'email_automation%'
ORDER BY p.code;

-- 4. Count total permissions
SELECT
    '4. SUMMARY' as check_type,
    COUNT(*) FILTER (WHERE code LIKE 'email_automation%') as total_email_automation_perms,
    COUNT(*) FILTER (WHERE code = 'email_automation_worker_view') as has_worker_view,
    COUNT(*) FILTER (WHERE code = 'email_automation_worker_edit') as has_worker_edit
FROM permissions;

-- 5. Check if sync trigger exists
SELECT
    '5. TRIGGER CHECK' as check_type,
    tgname as trigger_name,
    tgenabled as enabled
FROM pg_trigger
WHERE tgname = 'sync_permissions_trigger';

-- 6. Check if RPC functions exist
SELECT
    '6. RPC FUNCTIONS' as check_type,
    proname as function_name
FROM pg_proc
WHERE proname IN (
    'get_user_permissions_relational',
    'update_role_permissions_from_jsonb',
    'sync_role_permissions_recursive'
);
