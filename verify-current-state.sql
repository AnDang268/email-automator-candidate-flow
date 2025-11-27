-- ============================================================================
-- VERIFY CURRENT DATABASE STATE - Diagnostic Script
-- ============================================================================
-- Run this to check what's actually in the database right now
-- ============================================================================

\echo ''
\echo '============================================'
\echo '1. CHECK MODULE COUNT (should be 20+)'
\echo '============================================'
SELECT COUNT(*) as total_modules
FROM permissions
WHERE level = 0 AND is_active = true;

\echo ''
\echo '============================================'
\echo '2. LIST ALL MODULES (level 0)'
\echo '============================================'
SELECT code, name, path, is_active
FROM permissions
WHERE level = 0
ORDER BY code;

\echo ''
\echo '============================================'
\echo '3. CHECK CRITICAL MODULES'
\echo '============================================'
SELECT
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'candidates' AND level = 0)
         THEN '✅' ELSE '❌' END as candidates,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'applications' AND level = 0)
         THEN '✅' ELSE '❌' END as applications,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'email_templates' AND level = 0)
         THEN '✅' ELSE '❌' END as email_templates,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'analytics' AND level = 0)
         THEN '✅' ELSE '❌' END as analytics,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'calendar' AND level = 0)
         THEN '✅' ELSE '❌' END as calendar,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'routing_templates' AND level = 0)
         THEN '✅' ELSE '❌' END as routing_templates,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'evaluation' AND level = 0)
         THEN '✅' ELSE '❌' END as evaluation,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'network' AND level = 0)
         THEN '✅' ELSE '❌' END as network,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'assets' AND level = 0)
         THEN '✅' ELSE '❌' END as assets,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'contracts' AND level = 0)
         THEN '✅' ELSE '❌' END as contracts,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'user_resources' AND level = 0)
         THEN '✅' ELSE '❌' END as user_resources,
    CASE WHEN EXISTS (SELECT 1 FROM permissions WHERE code = 'master_data' AND level = 0)
         THEN '✅' ELSE '❌' END as master_data;

\echo ''
\echo '============================================'
\echo '4. CHECK SUPER_ADMIN ROLE'
\echo '============================================'
SELECT id, code, name, is_active
FROM roles
WHERE code = 'super_admin';

\echo ''
\echo '============================================'
\echo '5. CHECK PERMISSION GRANTS TO SUPER_ADMIN'
\echo '============================================'
WITH super_admin_role AS (
    SELECT id FROM roles WHERE code = 'super_admin'
)
SELECT COUNT(*) as total_grants
FROM role_permissions rp
WHERE rp.role_id = (SELECT id FROM super_admin_role);

\echo ''
\echo '============================================'
\echo '6. CHECK SPECIFIC MODULE GRANTS'
\echo '============================================'
WITH super_admin_role AS (
    SELECT id FROM roles WHERE code = 'super_admin'
)
SELECT
    p.code,
    p.name,
    p.path,
    p.level,
    CASE WHEN rp.id IS NOT NULL THEN '✅ Granted' ELSE '❌ NOT GRANTED' END as grant_status
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = (SELECT id FROM super_admin_role)
WHERE p.code IN (
    'candidates', 'candidates_view',
    'analytics', 'analytics_view',
    'calendar', 'calendar_view',
    'routing_templates', 'routing_templates_view',
    'evaluation', 'evaluation_view',
    'network', 'network_view',
    'assets', 'assets_view',
    'contracts', 'contracts_view',
    'user_resources', 'user_resources_view',
    'master_data', 'master_data_view'
)
ORDER BY p.code;

\echo ''
\echo '============================================'
\echo '7. CHECK MODULE-LEVEL ACTIONS (view, add, edit, delete)'
\echo '============================================'
SELECT
    module,
    COUNT(*) as action_count,
    STRING_AGG(code, ', ' ORDER BY code) as actions
FROM permissions
WHERE level = 1
  AND module IN ('candidates', 'analytics', 'calendar', 'routing_templates', 'evaluation')
GROUP BY module
ORDER BY module;

\echo ''
\echo '============================================'
\echo '8. CHECK IF PERMISSIONS WERE CREATED RECENTLY'
\echo '============================================'
SELECT
    DATE(created_at) as creation_date,
    COUNT(*) as permissions_created
FROM permissions
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY creation_date DESC;

\echo ''
\echo '============================================'
\echo '9. MISSING MODULES ANALYSIS'
\echo '============================================'
WITH expected_modules AS (
    SELECT unnest(ARRAY[
        'users', 'candidates', 'applications', 'email_templates',
        'email_logs', 'email_automation', 'reports', 'talent_pool',
        'system', 'network', 'contracts', 'assets', 'analytics',
        'calendar', 'user_resources', 'evaluation', 'routing_templates',
        'master_data', 'migrations', 'system_debug'
    ]) as module_code
),
actual_modules AS (
    SELECT code as module_code
    FROM permissions
    WHERE level = 0 AND is_active = true
)
SELECT em.module_code as missing_module
FROM expected_modules em
LEFT JOIN actual_modules am ON em.module_code = am.module_code
WHERE am.module_code IS NULL;

\echo ''
\echo '============================================'
\echo '10. CHECK RPC FUNCTIONS'
\echo '============================================'
SELECT
    proname as function_name,
    pg_get_functiondef(oid) IS NOT NULL as exists
FROM pg_proc
WHERE proname IN ('get_permission_structure', 'get_all_permissions_list', 'get_role_permissions_relational');

\echo ''
\echo '============================================'
\echo 'SUMMARY'
\echo '============================================'
\echo 'Expected:'
\echo '- Modules (level 0): 20+'
\echo '- Super admin grants: 80+'
\echo '- All critical modules (candidates, analytics, etc.): ✅'
\echo '- All modules have 4 actions (view, add, edit, delete)'
\echo ''
\echo 'If any checks fail, migrations need to be re-run!'
\echo '============================================'
