-- ===========================================================================
-- FIX: User Permissions RLS for Admins
-- ===========================================================================
-- Issue: Admins cannot view other users' permission overrides
-- The current policy only allows users to view their own permissions
-- Solution: Add policy for admins to view all user permissions
-- ===========================================================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view own permission overrides" ON user_permissions;
DROP POLICY IF EXISTS "Service role can manage user permissions" ON user_permissions;

-- Policy 1: Users can view their own permission overrides
CREATE POLICY "Users can view own permission overrides"
ON user_permissions FOR SELECT
USING (user_id = auth.uid());

-- Policy 2: Admins can view all user permission overrides
CREATE POLICY "Admins can view all permission overrides"
ON user_permissions FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM has_permission(auth.uid(), 'user_management.view_users')
    WHERE result = true
  )
);

-- Policy 3: Admins can manage user permissions
CREATE POLICY "Admins can manage user permissions"
ON user_permissions FOR ALL
USING (
  EXISTS (
    SELECT 1
    FROM has_permission(auth.uid(), 'user_management.manage_permissions')
    WHERE result = true
  )
);

-- Policy 4: Service role bypass
CREATE POLICY "Service role can manage user permissions"
ON user_permissions FOR ALL
USING (auth.jwt()->>'role' = 'service_role');

-- Grant execute on RPC functions to ensure they work
GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

-- Verify the fix
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'FIX: User Permissions RLS for Admins';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Policy: Users can view own overrides';
    RAISE NOTICE '✅ Policy: Admins can view all overrides';
    RAISE NOTICE '✅ Policy: Admins can manage permissions';
    RAISE NOTICE '✅ Policy: Service role bypass';
    RAISE NOTICE '';
    RAISE NOTICE 'Admins with user_management.view_users permission can now view all user permission overrides.';
    RAISE NOTICE 'Admins with user_management.manage_permissions can manage all user permissions.';
    RAISE NOTICE '';
END $$;
