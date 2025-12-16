-- ============================================================================
-- VERIFY: Individual Permission Dialog Fix Applied
-- ============================================================================
-- This verifies that migration 20251214000100 was applied successfully

-- Test 1: Check if get_all_permissions_list() function exists
SELECT 
    '✅ Test 1: Function Exists' as status,
    proname as function_name,
    pg_get_function_arguments(oid) as parameters,
    prokind as kind
FROM pg_proc
WHERE proname = 'get_all_permissions_list'
LIMIT 1;

-- If empty result → Migration NOT applied yet
-- Expected: 1 row with function details

-- Test 2: Execute the function and count results
SELECT 
    '✅ Test 2: Function Returns Data' as status,
    COUNT(*) as permission_count,
    COUNT(DISTINCT module) as module_count
FROM get_all_permissions_list();

-- Expected: permission_count > 0 (should be ~261)
-- If 0 → permissions table is empty

-- Test 3: Check sample permissions from function
SELECT 
    '✅ Test 3: Sample Permission Data' as status,
    id,
    code,
    name,
    module,
    level
FROM get_all_permissions_list()
WHERE module IN ('company_wiki', 'vote_show', 'candidates', 'master_data')
ORDER BY module, code
LIMIT 20;

-- Expected: Should show permissions from different modules

-- Test 4: Verify user_permissions table structure
SELECT 
    '✅ Test 4: user_permissions Table' as status,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'user_permissions'
ORDER BY ordinal_position;

-- Expected: Columns: user_id, permission_id, granted, granted_by, granted_at, expires_at, reason

-- Test 5: Check if migration was applied
SELECT 
    '✅ Test 5: Migration Applied' as status,
    version,
    name,
    executed_at
FROM supabase_migrations.schema_migrations
WHERE version LIKE '%20251214000100%'
ORDER BY executed_at DESC
LIMIT 1;

-- If empty → Migration NOT in database yet
-- Expected: 1 row with version 20251214000100

-- ============================================================================
-- TROUBLESHOOTING STEPS
-- ============================================================================
/*
IF Test 1 FAILS (function doesn't exist):
→ Run migration: supabase/migrations/20251214000100_fix_individual_permission_dialog.sql

IF Test 2 RETURNS 0 (no permissions):
→ Run permissions migration first to populate permissions table
→ Check: SELECT COUNT(*) FROM permissions WHERE is_active = true;

IF Test 5 SHOWS NO MIGRATION:
→ Migration file exists but not applied to database
→ Run: npx supabase db push (if using remote)
→ Or apply SQL directly in Supabase SQL Editor

EXPECTED UI BEHAVIOR AFTER FIX:
1. Navigate to /user-management
2. Click <UserCog> icon next to user
3. Dialog opens: "Quyền cá nhân - {email}"
4. Tab "Quyền hiện tại" → Shows "0" if no overrides (NORMAL)
5. Tab "Thêm quyền mới" → Dropdown loads with ~261 permissions ✅
6. Select permission → Grant or Revoke → Save
7. Permission appears in "Quyền hiện tại" tab

ERROR "Không thể tải danh sách người cá nhân":
→ This error is NOT from the dialog itself
→ Check browser Console (F12) for actual error
→ Likely RLS policy issue or missing RPC function

VERIFY IN BROWSER:
1. Open browser Console (F12)
2. Navigate to /user-management
3. Click <UserCog> icon
4. Check Console for errors related to:
   - get_all_permissions_list()
   - get_user_permission_overrides()
5. If "RPC call failed" → Check RPC function exists (Test 1)
6. If "permission denied" → Check RLS policies on user_permissions table
*/
