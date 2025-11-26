-- SQL Script to check Super Admin permissions and sidebar visibility

-- ============================================================================
-- SUPER ADMIN SIDEBAR DIAGNOSTIC
-- ============================================================================
-- This script diagnoses why Super Admin cannot see menu items in sidebar

\echo '=================================================='
\echo 'SUPER ADMIN SIDEBAR DIAGNOSTIC'
\echo '=================================================='
\echo ''

-- 1. Check Super Admin user profile
\echo '1. Super Admin User Profile:'
\echo '----------------------------'
SELECT
    id,
    email,
    full_name,
    role_code,
    role as legacy_role,
    is_active,
    created_at
FROM profiles
WHERE role_code = 'super_admin' OR role = 'super_admin'
ORDER BY created_at DESC
LIMIT 5;

\echo ''
\echo '2. Super Admin Role Definition:'
\echo '--------------------------------'
SELECT
    id,
    code,
    name,
    description,
    sort_order,
    is_active
FROM roles
WHERE code = 'super_admin';

\echo ''
\echo '3. All Permissions Granted to Super Admin:'
\echo '-------------------------------------------'
SELECT
    p.code as permission_code,
    p.name as permission_name,
    p.path,
    p.module,
    p.level,
    rp.granted,
    p.is_active
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND rp.granted = true
ORDER BY p.module, p.level, p.path;

\echo ''
\echo '4. Module-Level Permissions for Super Admin:'
\echo '----------------------------------------------'
SELECT
    p.module,
    COUNT(*) as permission_count,
    COUNT(CASE WHEN rp.granted = true THEN 1 END) as granted_count,
    BOOL_AND(rp.granted) as all_granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
GROUP BY p.module
ORDER BY p.module;

\echo ''
\echo '5. Missing Module Permissions for Super Admin:'
\echo '------------------------------------------------'
-- Find modules that exist but are not granted to super_admin
SELECT DISTINCT
    p.module,
    p.code,
    p.path,
    p.level
FROM permissions p
WHERE p.level = 0  -- Module-level
AND p.is_active = true
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = 'super_admin'
    AND rp.permission_id = p.id
    AND rp.granted = true
)
ORDER BY p.module;

\echo ''
\echo '6. Required Sidebar Menu Permissions:'
\echo '---------------------------------------'
-- These are the key permissions that affect sidebar visibility
SELECT
    p.code,
    p.name,
    p.path,
    COALESCE(rp.granted, false) as is_granted
FROM permissions p
LEFT JOIN role_permissions rp ON rp.permission_id = p.id
LEFT JOIN roles r ON r.id = rp.role_id AND r.code = 'super_admin'
WHERE p.code IN (
    'users_view',
    'master_data_view',
    'system_view',
    'candidates_view',
    'applications_view',
    'email_templates_view',
    'email_logs_view',
    'email_automation_scheduled_view',
    'analytics_view',
    'evaluation_view',
    'routing_templates_view',
    'calendar_view',
    'assets_view',
    'contracts_view',
    'network_view',
    'user_resources_view'
)
ORDER BY p.code;

\echo ''
\echo '7. Super Admin Action Permissions (view, add, edit, delete):'
\echo '--------------------------------------------------------------'
SELECT
    SUBSTRING(p.code FROM '(.+)_(view|add|edit|delete)$') as module,
    COUNT(CASE WHEN p.code LIKE '%_view' THEN 1 END) as view_permission,
    COUNT(CASE WHEN p.code LIKE '%_add' THEN 1 END) as add_permission,
    COUNT(CASE WHEN p.code LIKE '%_edit' THEN 1 END) as edit_permission,
    COUNT(CASE WHEN p.code LIKE '%_delete' THEN 1 END) as delete_permission,
    BOOL_AND(rp.granted) as all_granted
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND p.level = 1  -- Module action level
AND p.code ~ '_(view|add|edit|delete)$'
GROUP BY SUBSTRING(p.code FROM '(.+)_(view|add|edit|delete)$')
ORDER BY module;

\echo ''
\echo '8. Check get_role_permissions_relational function:'
\echo '----------------------------------------------------'
SELECT COUNT(*) as permission_count
FROM get_role_permissions_relational('super_admin');

\echo ''
\echo '9. Sample Permissions Structure:'
\echo '---------------------------------'
SELECT *
FROM get_role_permissions_relational('super_admin')
LIMIT 10;

\echo ''
\echo '=================================================='
\echo 'DIAGNOSIS SUMMARY'
\echo '=================================================='
\echo ''
\echo 'Check the results above:'
\echo '1. Does Super Admin user exist with correct role_code?'
\echo '2. Are all module permissions granted?'
\echo '3. Are there missing module permissions?'
\echo '4. Do required sidebar permissions exist and are granted?'
\echo ''
\echo 'If permissions are missing, run:'
\echo '  bash run-permissions-migration.sh'
\echo ''
\echo '=================================================='
