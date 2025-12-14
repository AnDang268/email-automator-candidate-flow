-- ============================================================================
-- DEBUG: Check Wiki Permissions for User's Role
-- ============================================================================
-- This checks why Wiki pages are missing and why checkboxes don't persist

-- Step 1: Check which role the current user has
SELECT 
    '1. Current User Role' as test,
    p.email,
    p.role_code,
    r.name as role_name
FROM profiles p
LEFT JOIN roles r ON r.code = p.role_code
WHERE p.id = auth.uid();

-- Step 2: Check if company_wiki permissions exist in database
SELECT 
    '2. Wiki Permissions in Database' as test,
    id,
    code,
    name,
    path,
    level,
    is_active
FROM permissions
WHERE path LIKE 'company_wiki%'
ORDER BY path;

-- Step 3: Check what wiki permissions are granted to user's role
WITH user_role AS (
    SELECT role_code FROM profiles WHERE id = auth.uid()
)
SELECT 
    '3. Wiki Permissions Granted to User Role' as test,
    p.code,
    p.name,
    p.path,
    p.level,
    rp.granted_at,
    CASE 
        WHEN rp.permission_id IS NOT NULL THEN '✅ GRANTED'
        ELSE '❌ NOT GRANTED'
    END as status
FROM permissions p
LEFT JOIN (
    SELECT rp.permission_id, rp.granted_at
    FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    WHERE r.code = (SELECT role_code FROM user_role)
) rp ON rp.permission_id = p.id
WHERE p.path LIKE 'company_wiki%'
AND p.is_active = true
ORDER BY p.path;

-- Step 4: Use RPC to get user's full permission structure
SELECT 
    '4. User Permissions via RPC' as test,
    (get_role_permissions_relational((SELECT role_code FROM profiles WHERE id = auth.uid())))->'company_wiki' as wiki_permissions;

-- Step 5: Check all permissions for the role
WITH user_role AS (
    SELECT role_code FROM profiles WHERE id = auth.uid()
)
SELECT 
    '5. ALL Permissions for User Role' as test,
    COUNT(*) as total_permissions,
    COUNT(CASE WHEN p.path LIKE 'company_wiki%' THEN 1 END) as wiki_permissions,
    COUNT(CASE WHEN p.path LIKE 'vote_show%' THEN 1 END) as vote_permissions,
    COUNT(CASE WHEN p.path LIKE 'candidates%' THEN 1 END) as candidate_permissions
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE r.code = (SELECT role_code FROM user_role);

-- Step 6: Get the permission structure via RPC
SELECT 
    '6. Permission Structure via get_permission_structure()' as test,
    jsonb_pretty(get_permission_structure()) as structure;

-- Step 7: Check role_permissions table directly
WITH user_role AS (
    SELECT role_code FROM profiles WHERE id = auth.uid()
)
SELECT 
    '7. Role Permissions Table (Last 20)' as test,
    r.code as role_code,
    p.code as permission_code,
    p.path,
    rp.granted_at
FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE r.code = (SELECT role_code FROM user_role)
ORDER BY rp.granted_at DESC
LIMIT 20;

-- ============================================================================
-- TROUBLESHOOTING GUIDE
-- ============================================================================
/*
EXPECTED RESULTS:

Test 1: Should show your email and role_code (e.g., "super_admin", "hr_staff")

Test 2: Should return 4+ rows with paths like:
- company_wiki
- company_wiki.admin
- company_wiki.admin.view
- company_wiki.admin.add
... etc

If EMPTY → Wiki permissions were never created!
→ Run migration to create company_wiki permissions

Test 3: Should show ✅ GRANTED for wiki permissions if they were saved
If all show ❌ NOT GRANTED → Permissions exist but not assigned to role
→ Check if save function worked

Test 4: Should return JSONB like:
{
  "admin": {
    "view": true,
    "add": true,
    ...
  }
}

If NULL or {} → RPC function not returning wiki permissions
→ Check update_role_permissions RPC

Test 5: Should show counts > 0 for wiki_permissions
If wiki_permissions = 0 → Role has NO wiki permissions granted
→ Need to tick checkboxes and save in UI

Test 6: Should return full nested structure
Check if company_wiki appears in the structure

Test 7: Shows what was ACTUALLY saved to database
If empty or no wiki entries → Save failed silently
→ Check browser Console for RPC errors

COMMON ISSUES:

Issue: "Wiki pages missing from sidebar"
→ Check Test 3 - if permissions not granted, pages won't show
→ Solution: Grant company_wiki.* permissions to your role

Issue: "Checkboxes don't persist after save"
→ Check Test 7 - verify data actually saved
→ Check browser Console for errors during save
→ Run: SELECT * FROM get_role_permissions_relational('super_admin');
→ Should return nested company_wiki structure

Issue: "No wiki permissions in Test 2"
→ Run migration: 20251214000003_rpc_support_4level.sql
→ Or create permissions manually

HOW TO FIX:

1. If permissions don't exist (Test 2 empty):
   → Run permission creation migration

2. If permissions exist but not granted (Test 3 shows ❌):
   → Open UI → Edit role → Tick wiki checkboxes → Save
   → Verify Test 7 shows new entries with recent granted_at timestamp

3. If UI checkboxes don't persist:
   → Check browser Console (F12) for RPC errors
   → Check: SELECT * FROM update_role_permissions('your_role', '{"company_wiki": {"admin": {"view": true}}}'::jsonb);
   → If error → Fix RPC function

4. If sidebar still missing Wiki:
   → Hard refresh browser (Ctrl+F5)
   → Check: usePermissions hook is loading permissions correctly
   → Navigate to /wiki manually to test
*/
