-- ============================================================================
-- Test RPC Function: get_user_permissions_relational
-- ============================================================================
-- This script tests if the RPC function correctly transforms FLAT→NESTED
-- Run with: psql "$DATABASE_URL" -f test-rpc-transform.sql
-- ============================================================================

\echo ''
\echo '============================================'
\echo 'TEST 1: Find Super Admin User'
\echo '============================================'
SELECT id, email, role_code
FROM profiles
WHERE role_code = 'super_admin'
LIMIT 1;

\echo ''
\echo '============================================'
\echo 'TEST 2: Call RPC Function'
\echo '============================================'
\echo 'Calling get_user_permissions_relational()...'

-- Get super admin ID
WITH super_admin AS (
    SELECT id
    FROM profiles
    WHERE role_code = 'super_admin'
    LIMIT 1
)
SELECT get_user_permissions_relational(id) as permissions
FROM super_admin;

\echo ''
\echo '============================================'
\echo 'TEST 3: Check Specific Modules'
\echo '============================================'
\echo 'Extracting specific module permissions...'

WITH super_admin AS (
    SELECT id
    FROM profiles
    WHERE role_code = 'super_admin'
    LIMIT 1
),
result AS (
    SELECT get_user_permissions_relational(id) as perms
    FROM super_admin
)
SELECT
    'analytics' as module,
    perms->'analytics' as permissions,
    CASE
        WHEN perms->'analytics'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result

UNION ALL

SELECT
    'candidates' as module,
    perms->'candidates' as permissions,
    CASE
        WHEN perms->'candidates'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result

UNION ALL

SELECT
    'calendar' as module,
    perms->'calendar' as permissions,
    CASE
        WHEN perms->'calendar'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result

UNION ALL

SELECT
    'routing_templates' as module,
    perms->'routing_templates' as permissions,
    CASE
        WHEN perms->'routing_templates'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result

UNION ALL

SELECT
    'network' as module,
    perms->'network' as permissions,
    CASE
        WHEN perms->'network'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result

UNION ALL

SELECT
    'email_automation' as module,
    perms->'email_automation' as permissions,
    CASE
        WHEN perms->'email_automation'->'scheduled'->'view' = 'true'::jsonb THEN '✅'
        ELSE '❌'
    END as has_view
FROM result;

\echo ''
\echo '============================================'
\echo 'TEST 4: Count Top-Level Modules'
\echo '============================================'

WITH super_admin AS (
    SELECT id
    FROM profiles
    WHERE role_code = 'super_admin'
    LIMIT 1
),
result AS (
    SELECT get_user_permissions_relational(id) as perms
    FROM super_admin
)
SELECT
    COUNT(*) as total_modules,
    CASE
        WHEN COUNT(*) >= 20 THEN '✅ PASS'
        ELSE '❌ FAIL - Expected 20+ modules'
    END as status
FROM result, jsonb_object_keys(perms);

\echo ''
\echo '============================================'
\echo 'TEST 5: List All Top-Level Modules'
\echo '============================================'

WITH super_admin AS (
    SELECT id
    FROM profiles
    WHERE role_code = 'super_admin'
    LIMIT 1
),
result AS (
    SELECT get_user_permissions_relational(id) as perms
    FROM super_admin
)
SELECT
    jsonb_object_keys(perms) as module_name
FROM result
ORDER BY 1;

\echo ''
\echo '============================================'
\echo 'EXPECTED RESULTS:'
\echo '============================================'
\echo 'TEST 2: Should return NESTED JSON like:'
\echo '  {"analytics": {"view": true, "add": true, ...}}'
\echo ''
\echo 'TEST 3: All modules should show ✅ has_view'
\echo ''
\echo 'TEST 4: Should show "✅ PASS" with 20+ modules'
\echo ''
\echo 'TEST 5: Should list all modules (analytics, candidates, calendar, etc.)'
\echo '============================================'
