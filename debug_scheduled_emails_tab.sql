-- ===========================================================================
-- DEBUG: Why "Email đã lên lịch" tab is not showing
-- ===========================================================================
-- Run this script to diagnose the issue
-- ===========================================================================

\echo '=========================================='
\echo 'STEP 1: Check if permissions exist'
\echo '=========================================='

SELECT
  code,
  name,
  path,
  level,
  is_active,
  parent_id
FROM permissions
WHERE path LIKE 'email_automation%'
ORDER BY level, path;

\echo ''
\echo '=========================================='
\echo 'STEP 2: Check if super_admin has permissions'
\echo '=========================================='

SELECT
  r.code as role_code,
  r.name as role_name,
  p.path as permission_path,
  rp.granted
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
LEFT JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'super_admin'
AND (p.path LIKE 'email_automation%' OR p.path IS NULL)
ORDER BY p.path;

\echo ''
\echo '=========================================='
\echo 'STEP 3: Check current user permissions'
\echo '=========================================='
\echo 'Replace YOUR_USER_ID with actual user ID'

-- Test with actual user
-- SELECT get_role_permissions_relational('super_admin');

\echo ''
\echo '=========================================='
\echo 'STEP 4: Expected vs Actual'
\echo '=========================================='

DO $$
DECLARE
  perm_count INTEGER;
  granted_count INTEGER;
BEGIN
  -- Count email_automation.scheduled permissions
  SELECT COUNT(*) INTO perm_count
  FROM permissions
  WHERE path LIKE 'email_automation.scheduled%';

  RAISE NOTICE 'Expected: 5 permissions (module + page + 4 actions)';
  RAISE NOTICE 'Actual: % permissions', perm_count;

  -- Count granted permissions
  SELECT COUNT(*) INTO granted_count
  FROM role_permissions rp
  JOIN permissions p ON rp.permission_id = p.id
  JOIN roles r ON rp.role_id = r.id
  WHERE r.code = 'super_admin'
  AND p.path LIKE 'email_automation.scheduled%'
  AND rp.granted = true;

  RAISE NOTICE 'Granted to super_admin: %', granted_count;

  IF perm_count = 0 THEN
    RAISE WARNING '❌ PROBLEM: Permissions do not exist - RUN MIGRATION!';
  ELSIF granted_count = 0 THEN
    RAISE WARNING '❌ PROBLEM: Permissions exist but not granted to super_admin';
  ELSE
    RAISE NOTICE '✅ Permissions exist and granted - Check frontend cache!';
  END IF;
END $$;

\echo ''
\echo '=========================================='
\echo 'STEP 5: Fix Instructions'
\echo '=========================================='
\echo 'If permissions do not exist:'
\echo '  Run: supabase/migrations/20251127000000_fix_permission_load_save.sql'
\echo ''
\echo 'If permissions exist but tab not showing:'
\echo '  1. Clear browser cache (Ctrl + Shift + Delete)'
\echo '  2. Hard refresh (Ctrl + F5)'
\echo '  3. Logout and login again'
\echo '  4. Check console: can.viewEmailAutomation() should return true'
\echo '=========================================='
