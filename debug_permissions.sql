-- ================================================================
-- DIAGNOSTIC QUERY TO CHECK PERMISSION DATA  
-- ================================================================
-- Run this in Supabase SQL Editor to see current state

-- 1. Check super_admin role permissions in JSONB format
SELECT
    id,
    code,
    name,
    jsonb_pretty(permissions) as permissions_jsonb
FROM roles
WHERE code = 'super_admin';

-- 2. Check super_admin permissions in relational format
SELECT
    r.code as role_code,
    p.code as permission_code,
    p.path as permission_path,
    rp.granted,
    p.module
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'super_admin'
  AND p.module IN ('vote_show', 'candidates', 'wiki')
ORDER BY p.module, p.code;

-- 3. Count total permissions by module
SELECT
    p.module,
    COUNT(*) as total_permissions,
    COUNT(CASE WHEN rp.granted = true THEN 1 END) as granted_count,
    COUNT(CASE WHEN rp.granted = false THEN 1 END) as denied_count
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = (
    SELECT id FROM roles WHERE code = 'super_admin'
)
GROUP BY p.module
ORDER BY p.module;

-- 4. Check if trigger exists and is enabled
SELECT
    tgname as trigger_name,
    tgenabled as enabled,
    pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger
WHERE tgname = 'sync_permissions_trigger';
