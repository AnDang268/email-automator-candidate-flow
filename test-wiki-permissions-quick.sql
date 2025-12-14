-- 🚀 Quick Test: Wiki Permissions in Sidebar

-- ========================================
-- 1. Check if wiki permissions exist
-- ========================================
SELECT '=== 📋 WIKI PERMISSIONS IN SYSTEM ===' as section;
SELECT 
  code,
  name,
  module,
  is_active
FROM permissions
WHERE code LIKE 'company_wiki%'
ORDER BY code;

-- ========================================
-- 2. Wiki permissions by role
-- ========================================
SELECT '=== 📊 WIKI PERMISSIONS BY ROLE ===' as section;
SELECT 
  r.code as role_code,
  r.name as role_name,
  p.code as permission_code,
  rp.granted,
  p.is_active
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
LEFT JOIN permissions p ON rp.permission_id = p.id
WHERE p.code LIKE 'company_wiki%'
ORDER BY r.code, p.code;

-- ========================================
-- 3. Users with wiki access
-- ========================================
SELECT '=== 👥 USERS WITH WIKI ACCESS ===' as section;
SELECT 
  prof.email,
  prof.role_code,
  r.name as role_name,
  prof.is_active,
  COUNT(DISTINCT CASE WHEN p.code = 'company_wiki' THEN 1 END) as has_wiki_module,
  COUNT(DISTINCT CASE WHEN p.code LIKE 'company_wiki_admin%' THEN 1 END) as has_admin_perms
FROM profiles prof
LEFT JOIN roles r ON prof.role_code = r.code
LEFT JOIN role_permissions rp ON r.id = rp.role_id AND rp.granted = true
LEFT JOIN permissions p ON rp.permission_id = p.id
WHERE prof.is_active = true
GROUP BY prof.email, prof.role_code, r.name, prof.is_active
ORDER BY prof.email;

-- ========================================
-- 4. Check JSONB permissions (old system)
-- ========================================
SELECT '=== 🗂️ JSONB PERMISSIONS (OLD SYSTEM) ===' as section;
SELECT 
  role_name,
  permissions->'company_wiki' as company_wiki_permissions
FROM roles
WHERE permissions IS NOT NULL
ORDER BY role_name;
