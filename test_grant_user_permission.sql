-- ============================================================================
-- TEST INDIVIDUAL PERMISSION GRANT FUNCTION
-- ============================================================================
-- This tests the grant_user_permission() RPC that's used in the UI

-- Test 1: Verify RPC function exists
SELECT 
    '1. RPC Function Exists' as test_name,
    proname as function_name,
    pg_get_function_arguments(oid) as parameters
FROM pg_proc
WHERE proname = 'grant_user_permission';

-- Test 2: Check user_permissions table structure
SELECT 
    '2. user_permissions Table Structure' as test_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'user_permissions'
ORDER BY ordinal_position;

-- Test 3: Get current user ID (the one running this query)
SELECT 
    '3. Current User Info' as test_name,
    auth.uid() as current_user_id,
    p.email,
    p.full_name,
    p.role_code
FROM profiles p
WHERE p.id = auth.uid();

-- Test 4: Check available permissions to grant
SELECT 
    '4. Sample Available Permissions' as test_name,
    id,
    code,
    name,
    path,
    module
FROM permissions
WHERE is_active = true
  AND module IN ('company_wiki', 'vote_show', 'candidates')
ORDER BY module, path
LIMIT 10;

-- Test 5: Try granting a permission (UNCOMMENT to actually test)
-- WARNING: This will modify data! Only run if you want to test the function.
/*
SELECT grant_user_permission(
    p_user_id := auth.uid(),  -- Grant to yourself for testing
    p_permission_code := 'company_wiki_admin_create',  -- Replace with actual permission code
    p_granted := true,
    p_reason := 'Testing grant_user_permission RPC',
    p_expires_at := NULL
);
*/

-- Test 6: Check current user's individual permissions
SELECT 
    '6. Current User Individual Permissions' as test_name,
    up.permission_id,
    p.code as permission_code,
    p.name as permission_name,
    up.granted,
    up.granted_at,
    up.expires_at,
    up.reason
FROM user_permissions up
JOIN permissions p ON p.id = up.permission_id
WHERE up.user_id = auth.uid()
ORDER BY up.granted_at DESC;

-- Test 7: Check RLS policies on user_permissions table
SELECT 
    '7. RLS Policies on user_permissions' as test_name,
    policyname,
    cmd as operation,
    qual as condition
FROM pg_policies
WHERE tablename = 'user_permissions'
ORDER BY policyname;

-- ============================================================================
-- TROUBLESHOOTING GUIDE
-- ============================================================================
/*
COMMON ISSUES:

1. "Function not found" (grant_user_permission)
   → Migration 20251124110000_user_permission_rpc_functions.sql chưa chạy
   → Fix: Run migration via Supabase Dashboard

2. "Permission denied" when granting
   → RLS policy blocking insert
   → Only admins can grant permissions
   → Check: SELECT * FROM profiles WHERE id = auth.uid(); (verify role_code)

3. "Permission code not found"
   → Invalid permission code
   → Check: SELECT code FROM permissions WHERE is_active = true LIMIT 20;
   → Use exact code from permissions table

4. "User this chưa có quyền cá nhân nào" in UI
   → user_permissions table empty for this user
   → Expected if user hasn't been granted any individual overrides yet
   → Switch to "Thêm quyền mới" tab to grant permissions

5. Dropdown in "Thêm quyền mới" tab is empty
   → get_all_permissions_list() RPC missing or returning empty
   → Run: SELECT * FROM get_all_permissions_list();
   → Should return array of permissions

HOW TO TEST IN UI:
1. Navigate to /user-management
2. Find user ancldt@gmail.com (or any user)
3. Click <UserCog> icon (Quyền cá nhân)
4. Tab "Thêm quyền mới"
5. Select a permission from dropdown
6. Choose "✓ Cấp quyền" or "✗ Thu hồi quyền"
7. Add reason (optional)
8. Add expiry days (optional)
9. Click "Cấp quyền"
10. Should see success toast
11. Switch to "Quyền hiện tại" tab to verify

EXPECTED BEHAVIOR:
- Dropdown loads all active permissions
- Grant creates record in user_permissions with granted=true
- Revoke creates record with granted=false (deny)
- Can set expiry date (calculated from days)
- Can add reason for audit trail
- Changes immediately visible in "Quyền hiện tại" tab

ERROR IN SCREENSHOT:
The error "Failed to run sql query: ERROR: 42601: syntax error at or near '\'"
indicates the script had \echo commands which only work in psql, not Supabase Dashboard.
This has been FIXED - verify_permission_system_works.sql now uses SELECT statements instead.
*/
