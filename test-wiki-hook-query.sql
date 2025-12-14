-- 🧪 Test useWikiPermissions Hook Query
-- This simulates the exact query that useWikiPermissions hook runs

-- ⚠️ CHANGE THIS to your test user email
DO $$
DECLARE
  test_email TEXT := 'your.email@example.com';  -- CHANGE ME
  test_user_id UUID;
  test_role_code TEXT;
  test_is_active BOOLEAN;
BEGIN
  -- Get user info
  SELECT id, role_code, is_active
  INTO test_user_id, test_role_code, test_is_active
  FROM profiles
  WHERE email = test_email;

  IF test_user_id IS NULL THEN
    RAISE NOTICE '❌ User not found: %', test_email;
    RAISE NOTICE '';
    RAISE NOTICE '📋 Available users:';
    FOR test_email IN 
      SELECT email FROM profiles WHERE is_active = true ORDER BY email LIMIT 5
    LOOP
      RAISE NOTICE '  - %', test_email;
    END LOOP;
    RETURN;
  END IF;

  RAISE NOTICE '=== 👤 USER INFO ===';
  RAISE NOTICE 'Email: %', test_email;
  RAISE NOTICE 'User ID: %', test_user_id;
  RAISE NOTICE 'Role Code: %', test_role_code;
  RAISE NOTICE 'Is Active: %', test_is_active;
  RAISE NOTICE '';
END $$;

-- ========================================
-- Query 1: Get role permissions (simulates hook query)
-- ========================================
SELECT '=== 📋 ROLE PERMISSIONS (from role_permissions table) ===' as section;

-- Replace 'your.email@example.com' with actual email
WITH user_profile AS (
  SELECT id, role_code, is_active
  FROM profiles
  WHERE email = 'your.email@example.com'  -- CHANGE ME
)
SELECT 
  rp.granted,
  p.code as permission_code,
  p.name as permission_name,
  p.is_active as permission_is_active
FROM user_profile up
JOIN roles r ON r.code = up.role_code
JOIN role_permissions rp ON rp.role_id = r.id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.code LIKE 'company_wiki%'
  AND p.is_active = true
  AND rp.granted = true
ORDER BY p.code;

-- ========================================
-- Query 2: Get user-specific permission overrides
-- ========================================
SELECT '=== 🎯 USER PERMISSION OVERRIDES (from user_permissions table) ===' as section;

WITH user_profile AS (
  SELECT id FROM profiles WHERE email = 'your.email@example.com'  -- CHANGE ME
)
SELECT 
  up.granted,
  p.code as permission_code,
  p.name as permission_name,
  p.is_active as permission_is_active
FROM user_profile u
JOIN user_permissions up ON up.user_id = u.id
JOIN permissions p ON p.id = up.permission_id
WHERE p.code LIKE 'company_wiki%'
  AND p.is_active = true
ORDER BY p.code;

-- ========================================
-- Query 3: Simulate permission map building
-- ========================================
SELECT '=== 🗺️ PERMISSION MAP (what hook builds) ===' as section;

WITH user_profile AS (
  SELECT id, role_code FROM profiles WHERE email = 'your.email@example.com'  -- CHANGE ME
),
role_perms AS (
  SELECT p.code, rp.granted
  FROM user_profile up
  JOIN roles r ON r.code = up.role_code
  JOIN role_permissions rp ON rp.role_id = r.id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE p.code LIKE 'company_wiki%'
    AND p.is_active = true
),
user_perms AS (
  SELECT p.code, up.granted
  FROM user_profile u
  JOIN user_permissions up ON up.user_id = u.id
  JOIN permissions p ON p.id = up.permission_id
  WHERE p.code LIKE 'company_wiki%'
    AND p.is_active = true
)
SELECT 
  COALESCE(up.code, rp.code) as permission_code,
  COALESCE(up.granted, rp.granted) as granted,
  CASE 
    WHEN up.code IS NOT NULL THEN 'User Override'
    ELSE 'Role Default'
  END as source
FROM role_perms rp
FULL OUTER JOIN user_perms up ON rp.code = up.code
ORDER BY permission_code;

-- ========================================
-- Query 4: Check specific permissions used by sidebar
-- ========================================
SELECT '=== 🎯 SIDEBAR-SPECIFIC PERMISSIONS ===' as section;

WITH user_profile AS (
  SELECT id, role_code FROM profiles WHERE email = 'your.email@example.com'  -- CHANGE ME
),
perm_map AS (
  SELECT p.code, COALESCE(up_user.granted, rp.granted, false) as granted
  FROM permissions p
  LEFT JOIN user_profile profile ON true
  LEFT JOIN roles r ON r.code = profile.role_code
  LEFT JOIN role_permissions rp ON rp.role_id = r.id AND rp.permission_id = p.id
  LEFT JOIN user_permissions up_user ON up_user.user_id = profile.id AND up_user.permission_id = p.id
  WHERE p.code IN ('company_wiki', 'company_wiki_admin_view')
)
SELECT 
  'canAccessWiki (Wiki Menu Visible)' as permission_check,
  code as permission_code,
  granted as has_permission
FROM perm_map WHERE code = 'company_wiki'
UNION ALL
SELECT 
  'canAccessAdmin (Wiki Admin Visible)' as permission_check,
  code as permission_code,
  granted as has_permission
FROM perm_map WHERE code = 'company_wiki_admin_view';

-- ========================================
-- Summary
-- ========================================
SELECT '=== ✅ EXPECTED RESULTS ===' as section;
SELECT 
  'If canAccessWiki = true → Wiki menu VISIBLE' as expectation
UNION ALL
SELECT 'If canAccessAdmin = true → Wiki Admin VISIBLE';
