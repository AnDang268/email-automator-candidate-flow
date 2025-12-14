-- ============================================================================
-- FIX: Individual Permission Dialog Not Loading
-- ============================================================================
-- Issue: "User này chưa có quyền cá nhân nào" - dropdown doesn't load permissions

-- Step 1: Ensure get_all_permissions_list() function exists
DROP FUNCTION IF EXISTS get_all_permissions_list();

CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE (
    id uuid,
    code text,
    name text,
    path text,
    module text,
    level int
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.code,
        p.name,
        p.path,
        SPLIT_PART(p.path, '.', 1) as module,
        p.level
    FROM permissions p
    WHERE p.is_active = true
    ORDER BY p.module, p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

COMMENT ON FUNCTION get_all_permissions_list IS 
'Returns all active permissions for user permission override dialog';

-- Step 2: Verify grant_user_permission() exists and works
-- (Already created in 20251124110000_user_permission_rpc_functions.sql)

-- Step 3: Test the function
DO $$
DECLARE
    perm_count int;
BEGIN
    SELECT COUNT(*) INTO perm_count
    FROM get_all_permissions_list();
    
    IF perm_count > 0 THEN
        RAISE NOTICE '✅ get_all_permissions_list() works - returned % permissions', perm_count;
    ELSE
        RAISE WARNING '⚠️ get_all_permissions_list() returned 0 permissions';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING '❌ get_all_permissions_list() failed: %', SQLERRM;
END;
$$;

-- Step 4: Verify user_permissions table structure
DO $$
BEGIN
    -- Check if table exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_permissions') THEN
        RAISE EXCEPTION 'user_permissions table does not exist!';
    END IF;
    
    -- Check required columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_permissions' AND column_name = 'permission_id') THEN
        RAISE EXCEPTION 'user_permissions.permission_id column missing!';
    END IF;
    
    RAISE NOTICE '✅ user_permissions table structure OK';
END;
$$;

-- Step 5: Show sample data for testing
SELECT 
    'Sample permissions for testing' as note,
    id,
    code,
    name,
    path,
    module
FROM get_all_permissions_list()
LIMIT 10;

-- ============================================================================
-- TROUBLESHOOTING
-- ============================================================================
/*
TEST IN BROWSER:
1. Navigate to /user-management
2. Click <UserCog> icon next to user
3. Dialog opens: "Quyền cá nhân - {email}"
4. Tab "Thêm quyền mới"
5. Dropdown "Chọn permission" should load with permissions

IF STILL NOT WORKING:
1. Open browser console (F12)
2. Look for error: "Error loading permissions"
3. Check Network tab for failed RPC call
4. Verify RLS policies allow reading permissions table

MANUAL TEST:
Run this in Supabase Dashboard:
    SELECT * FROM get_all_permissions_list() LIMIT 5;

Should return:
id | code | name | path | module | level
---|------|------|------|--------|------
...| users_view | View Users | users.view | users | 1
...| company_wiki_admin_create | Create Wiki Post | company_wiki.admin.create | company_wiki | 2

IF EMPTY:
- Check: SELECT COUNT(*) FROM permissions WHERE is_active = true;
- Should be > 0
- If 0, permissions not seeded properly

ERROR "permission denied for function get_all_permissions_list":
- RLS blocking access
- Fix: GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;
*/
