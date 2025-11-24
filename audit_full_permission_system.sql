-- ===========================================================================
-- FULL PERMISSION SYSTEM AUDIT
-- ===========================================================================
-- Comprehensive check of entire permission system
-- ===========================================================================

\echo '=========================================='
\echo 'FULL PERMISSION SYSTEM AUDIT'
\echo '=========================================='
\echo ''

-- =============================================================================
-- PART 1: DATABASE SCHEMA CHECK
-- =============================================================================
\echo '1. SCHEMA: Checking tables exist...'
SELECT
    table_name,
    CASE WHEN table_name IN ('permissions', 'roles', 'role_permissions', 'user_permissions')
    THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('permissions', 'roles', 'role_permissions', 'user_permissions')
ORDER BY table_name;

\echo ''
\echo '2. SCHEMA: Checking permissions table columns...'
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'permissions'
ORDER BY ordinal_position;

\echo ''
\echo '3. SCHEMA: Checking role_permissions table columns...'
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'role_permissions'
ORDER BY ordinal_position;

-- =============================================================================
-- PART 2: DATA CHECK
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 2: DATA IN TABLES'
\echo '=========================================='

\echo ''
\echo '4. DATA: Total permissions count by module...'
SELECT
    COALESCE(module, 'NO MODULE') as module,
    COUNT(*) as total_perms,
    COUNT(*) FILTER (WHERE is_active = true) as active_perms
FROM permissions
GROUP BY module
ORDER BY module;

\echo ''
\echo '5. DATA: Email automation permissions detail...'
SELECT
    code,
    name,
    path,
    level,
    parent_id,
    is_active
FROM permissions
WHERE code LIKE 'email%'
ORDER BY
    CASE WHEN code LIKE 'email_automation%' THEN 1
         WHEN code LIKE 'email_template%' THEN 2
         ELSE 3 END,
    code;

\echo ''
\echo '6. DATA: Roles in system...'
SELECT
    code,
    name,
    is_active,
    (SELECT COUNT(*) FROM role_permissions WHERE role_id = roles.id) as total_permissions
FROM roles
ORDER BY code;

\echo ''
\echo '7. DATA: Super admin permissions count by module...'
SELECT
    p.module,
    COUNT(*) as granted_perms
FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
JOIN roles r ON r.id = rp.role_id
WHERE r.code = 'super_admin'
AND rp.granted = true
GROUP BY p.module
ORDER BY p.module;

\echo ''
\echo '8. DATA: Email permissions for super_admin (DETAILED)...'
SELECT
    p.code,
    p.name,
    p.path,
    rp.granted,
    CASE WHEN rp.id IS NULL THEN 'NOT GRANTED' ELSE 'IN ROLE_PERMISSIONS' END as status
FROM permissions p
LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = (
    SELECT id FROM roles WHERE code = 'super_admin'
)
WHERE p.code LIKE 'email%'
ORDER BY p.code;

-- =============================================================================
-- PART 3: RPC FUNCTIONS CHECK
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 3: RPC FUNCTIONS'
\echo '=========================================='

\echo ''
\echo '9. RPC: Check functions exist...'
SELECT
    proname as function_name,
    pronargs as num_args,
    prorettype::regtype as return_type
FROM pg_proc
WHERE proname IN (
    'get_user_permissions_relational',
    'get_role_permissions_relational',
    'update_role_permissions_from_jsonb',
    'rebuild_role_permissions_jsonb',
    'sync_role_permissions_recursive'
)
ORDER BY proname;

\echo ''
\echo '10. RPC: Test get_role_permissions_relational for super_admin...'
SELECT jsonb_pretty(
    get_role_permissions_relational('super_admin')
) as super_admin_permissions;

-- =============================================================================
-- PART 4: TRIGGERS CHECK
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 4: TRIGGERS'
\echo '=========================================='

\echo ''
\echo '11. TRIGGERS: Check triggers on roles table...'
SELECT
    tgname as trigger_name,
    tgenabled as enabled,
    tgtype as trigger_type
FROM pg_trigger
WHERE tgrelid = 'roles'::regclass
AND tgname NOT LIKE 'RI_%'
ORDER BY tgname;

-- =============================================================================
-- PART 5: JSONB PERMISSIONS (for backward compatibility check)
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 5: JSONB PERMISSIONS (LEGACY)'
\echo '=========================================='

\echo ''
\echo '12. JSONB: Super admin permissions column...'
SELECT
    code,
    CASE
        WHEN permissions IS NULL THEN 'NULL'
        WHEN permissions = '{}'::jsonb THEN 'EMPTY OBJECT'
        ELSE 'HAS DATA'
    END as jsonb_status,
    jsonb_object_keys(permissions) as modules
FROM roles
WHERE code = 'super_admin';

\echo ''
\echo '13. JSONB: Email automation in JSONB...'
SELECT
    code,
    jsonb_pretty(permissions->'email_automation') as email_automation_jsonb
FROM roles
WHERE code = 'super_admin';

-- =============================================================================
-- PART 6: MIGRATION STATUS
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 6: MIGRATION STATUS'
\echo '=========================================='

\echo ''
\echo '14. MIGRATIONS: Recent permission-related migrations...'
SELECT
    version,
    name,
    executed_at
FROM supabase_migrations.schema_migrations
WHERE name LIKE '%permission%'
   OR name LIKE '%email_automation%'
   OR version LIKE '202511%'
ORDER BY version DESC
LIMIT 20;

-- =============================================================================
-- PART 7: CRITICAL ISSUES DETECTION
-- =============================================================================
\echo ''
\echo '=========================================='
\echo 'PART 7: POTENTIAL ISSUES'
\echo '=========================================='

\echo ''
\echo '15. ISSUES: Permissions without path...'
SELECT COUNT(*) as perms_without_path
FROM permissions
WHERE path IS NULL OR path = '';

\echo ''
\echo '16. ISSUES: Active permissions not granted to super_admin...'
SELECT
    p.code,
    p.name,
    p.path
FROM permissions p
WHERE p.is_active = true
AND p.code NOT LIKE 'system_%'
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = 'super_admin'
    AND rp.permission_id = p.id
    AND rp.granted = true
)
ORDER BY p.module, p.code
LIMIT 20;

\echo ''
\echo '17. ISSUES: Duplicate permission codes...'
SELECT code, COUNT(*) as count
FROM permissions
GROUP BY code
HAVING COUNT(*) > 1;

\echo ''
\echo '=========================================='
\echo 'AUDIT COMPLETE'
\echo '=========================================='
