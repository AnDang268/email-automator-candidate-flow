-- ============================================================================
-- VERIFY MIGRATION 20250812002000 IS IDEMPOTENT
-- ============================================================================
-- This script checks if the migration can be safely re-run

-- Test 1: Check if roles table exists
SELECT 
    '1. Roles Table' as test,
    COUNT(*) as record_count,
    COUNT(DISTINCT code) as unique_codes
FROM roles;

-- Test 2: Check if permissions table exists
SELECT 
    '2. Permissions Table' as test,
    COUNT(*) as record_count,
    COUNT(DISTINCT code) as unique_codes
FROM permissions;

-- Test 3: Check if role_permissions junction exists
SELECT 
    '3. Role-Permissions Mapping' as test,
    COUNT(*) as total_assignments,
    COUNT(DISTINCT role_id) as roles_with_permissions
FROM role_permissions;

-- Test 4: Check if user_permissions table exists
SELECT 
    '4. User Permissions Table' as test,
    COUNT(*) as total_overrides
FROM user_permissions;

-- Test 5: Verify triggers exist
SELECT 
    '5. Triggers' as test,
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    tgenabled as enabled
FROM pg_trigger
WHERE tgname IN ('update_roles_updated_at', 'update_permissions_updated_at')
ORDER BY tgname;

-- Test 6: Verify RLS policies exist
SELECT 
    '6. RLS Policies' as test,
    schemaname,
    tablename,
    policyname
FROM pg_policies
WHERE tablename IN ('roles', 'permissions', 'role_permissions', 'user_permissions')
ORDER BY tablename, policyname;

-- Test 7: Check default roles created
SELECT 
    '7. Default Roles' as test,
    code,
    name,
    is_active
FROM roles
WHERE code IN ('super_admin', 'hr_admin', 'hr_staff', 'user', 'vote_admin')
ORDER BY code;

-- Test 8: Check indexes exist
SELECT 
    '8. Performance Indexes' as test,
    indexname,
    tablename
FROM pg_indexes
WHERE indexname IN (
    'idx_profiles_role_code',
    'idx_role_permissions_role_id',
    'idx_role_permissions_permission_id',
    'idx_user_permissions_user_id',
    'idx_user_permissions_permission_id'
)
ORDER BY tablename, indexname;

-- Test 9: Verify function exists
SELECT 
    '9. Updated_at Function' as test,
    proname as function_name,
    pg_get_function_arguments(oid) as arguments
FROM pg_proc
WHERE proname = 'update_updated_at_column';

-- Test 10: Summary health check
SELECT 
    '10. System Health' as test,
    'Total Active Roles' as metric,
    COUNT(*)::text as value
FROM roles WHERE is_active = true
UNION ALL
SELECT 
    '10. System Health',
    'Total Active Permissions',
    COUNT(*)::text
FROM permissions WHERE is_active = true
UNION ALL
SELECT 
    '10. System Health',
    'Role-Permission Assignments',
    COUNT(*)::text
FROM role_permissions
UNION ALL
SELECT 
    '10. System Health',
    'Profiles with role_code',
    COUNT(*)::text
FROM profiles WHERE role_code IS NOT NULL;

-- ============================================================================
-- EXPECTED RESULTS
-- ============================================================================
/*
Test 1: Should show 5 roles (super_admin, hr_admin, hr_staff, user, vote_admin)
Test 2: Should show 12 permissions (vote_show and hr modules)
Test 3: Should show role-permission mappings (varies by role)
Test 4: May be 0 if no individual permissions granted yet
Test 5: Should show 2 triggers (update_roles_updated_at, update_permissions_updated_at)
Test 6: Should show 8 policies (4 admin policies + 4 read policies)
Test 7: Should list all 5 default roles with is_active=true
Test 8: Should show all 5 indexes
Test 9: Should show update_updated_at_column function
Test 10: Summary statistics

IF ANY TEST FAILS:
- Migration may not have run successfully
- Re-run migration 20250812002000_add_role_code_and_permissions.sql
- Migration is now IDEMPOTENT (safe to re-run)
- All objects use DROP IF EXISTS / CREATE IF NOT EXISTS / ON CONFLICT DO NOTHING

TO RE-RUN MIGRATION:
1. Copy migration file content
2. Paste into Supabase Dashboard SQL Editor
3. Execute
4. Should complete without errors
5. Re-run this verification script
*/
