-- 🔧 Fix Wiki Permissions - Check and Assign

-- ========================================
-- STEP 1: Check current role structure
-- ========================================
SELECT '=== 📋 CURRENT ROLES IN DATABASE ===' as section;
SELECT 
  code,
  name,
  is_active,
  created_at
FROM roles
ORDER BY name;

-- ========================================
-- STEP 2: Check if wiki permissions exist
-- ========================================
SELECT '=== 🔑 WIKI PERMISSIONS AVAILABLE ===' as section;
SELECT COUNT(*) as wiki_permission_count
FROM permissions
WHERE code LIKE 'company_wiki%';

-- ========================================
-- STEP 3: Check current role_permissions
-- ========================================
SELECT '=== 🔗 CURRENT WIKI ROLE PERMISSIONS ===' as section;
SELECT 
  r.code as role_code,
  r.name as role_name,
  COUNT(rp.id) as assigned_wiki_permissions
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
LEFT JOIN permissions p ON rp.permission_id = p.id AND p.code LIKE 'company_wiki%'
GROUP BY r.code, r.name
ORDER BY r.name;

-- ========================================
-- STEP 4: MANUAL FIX - Assign wiki permissions to ALL roles
-- ========================================
-- Run this if no permissions assigned:

DO $$
DECLARE
  role_record RECORD;
  wiki_perm_count INTEGER;
BEGIN
  -- Check if wiki permissions exist
  SELECT COUNT(*) INTO wiki_perm_count
  FROM permissions
  WHERE code LIKE 'company_wiki%';
  
  IF wiki_perm_count = 0 THEN
    RAISE NOTICE '❌ No wiki permissions found. Run migration 20251211000001_add_wiki_portal_permissions.sql first';
    RETURN;
  END IF;

  RAISE NOTICE '✅ Found % wiki permissions', wiki_perm_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Assigning wiki permissions to all roles...';
  RAISE NOTICE '';

  -- Loop through all active roles
  FOR role_record IN 
    SELECT id, code, name 
    FROM roles 
    WHERE is_active = true
  LOOP
    -- Assign ALL wiki permissions to each role (can customize later per role)
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT 
      role_record.id,
      p.id,
      true
    FROM permissions p
    WHERE p.code LIKE 'company_wiki%'
    ON CONFLICT (role_id, permission_id) DO UPDATE SET granted = true;
    
    RAISE NOTICE '  ✅ % (%) - Assigned % wiki permissions', 
      role_record.name, 
      role_record.code,
      wiki_perm_count;
  END LOOP;

  RAISE NOTICE '';
  RAISE NOTICE '🎉 Wiki permissions assignment completed!';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next steps:';
  RAISE NOTICE '  1. Restart your app to clear permission cache';
  RAISE NOTICE '  2. Check sidebar - Wiki menu should be visible';
  RAISE NOTICE '  3. Customize permissions per role in role_permissions table';
END $$;

-- ========================================
-- STEP 5: Verify after fix
-- ========================================
SELECT '=== ✅ VERIFICATION AFTER FIX ===' as section;
SELECT 
  r.code as role_code,
  r.name as role_name,
  COUNT(DISTINCT CASE WHEN p.code = 'company_wiki' THEN 1 END) as has_module,
  COUNT(DISTINCT CASE WHEN p.code LIKE 'company_wiki_admin%' THEN 1 END) as has_admin,
  COUNT(DISTINCT p.id) as total_wiki_perms
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id AND rp.granted = true
LEFT JOIN permissions p ON rp.permission_id = p.id AND p.code LIKE 'company_wiki%'
GROUP BY r.code, r.name
ORDER BY r.name;
