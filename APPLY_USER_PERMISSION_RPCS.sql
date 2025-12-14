-- ============================================================================
-- APPLY ALL USER PERMISSION RPC FUNCTIONS
-- ============================================================================
-- Run this in Supabase SQL Editor to fix "Không thể tải danh sách quyền cá nhân"
-- ============================================================================

-- Step 1: Drop existing functions (clean slate)
DROP FUNCTION IF EXISTS get_user_permission_overrides(UUID);
DROP FUNCTION IF EXISTS get_all_permissions_list();
DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP);
DROP FUNCTION IF EXISTS remove_user_permission_override(UUID, TEXT);

-- ============================================================================
-- FUNCTION 1: get_user_permission_overrides
-- ============================================================================
-- Returns list of permission overrides for a specific user
-- Used in "Quyền hiện tại" tab

CREATE OR REPLACE FUNCTION get_user_permission_overrides(p_user_id UUID)
RETURNS TABLE (
    permission_code TEXT,
    permission_name TEXT,
    permission_path TEXT,
    granted BOOLEAN,
    granted_by_email TEXT,
    granted_at TIMESTAMP,
    expires_at TIMESTAMP,
    reason TEXT,
    is_expired BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.code,
        p.name,
        p.path,
        up.granted,
        COALESCE(granted_prof.email, 'System') as granted_by_email,
        up.granted_at,
        up.expires_at,
        up.reason,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW()) as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    LEFT JOIN profiles granted_prof ON granted_prof.id = up.granted_by
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;

COMMENT ON FUNCTION get_user_permission_overrides IS 
'Returns list of all permission overrides for a specific user';

-- ============================================================================
-- FUNCTION 2: get_all_permissions_list
-- ============================================================================
-- Returns all active permissions for dropdown in "Thêm quyền mới" tab

CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE (
    id UUID,
    code TEXT,
    name TEXT,
    path TEXT,
    module TEXT,
    level INT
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
    ORDER BY p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

COMMENT ON FUNCTION get_all_permissions_list IS 
'Returns all active permissions for user permission override dialog';

-- ============================================================================
-- FUNCTION 3: grant_user_permission
-- ============================================================================
-- Grant or revoke individual permission for a user

CREATE OR REPLACE FUNCTION grant_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN DEFAULT true,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP DEFAULT NULL
)
RETURNS TABLE(success BOOLEAN, message TEXT, permission_id UUID) AS $$
DECLARE
    v_permission_id UUID;
    v_granted_by UUID;
    v_user_exists BOOLEAN;
BEGIN
    -- Get current user ID (the one granting the permission)
    v_granted_by := auth.uid();
    
    IF v_granted_by IS NULL THEN
        RETURN QUERY SELECT false, 'Unauthorized - Not logged in'::TEXT, NULL::UUID;
        RETURN;
    END IF;

    -- Verify target user exists
    SELECT EXISTS(SELECT 1 FROM profiles WHERE id = p_user_id) INTO v_user_exists;
    
    IF NOT v_user_exists THEN
        RETURN QUERY SELECT false, 'User not found'::TEXT, NULL::UUID;
        RETURN;
    END IF;

    -- Get permission ID
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code AND is_active = true;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found: ' || p_permission_code, NULL::UUID;
        RETURN;
    END IF;

    -- Insert or update user_permissions
    INSERT INTO user_permissions (
        user_id,
        permission_id,
        granted,
        granted_by,
        granted_at,
        expires_at,
        reason
    )
    VALUES (
        p_user_id,
        v_permission_id,
        p_granted,
        v_granted_by,
        NOW(),
        p_expires_at,
        p_reason
    )
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET
        granted = EXCLUDED.granted,
        granted_by = EXCLUDED.granted_by,
        granted_at = EXCLUDED.granted_at,
        expires_at = EXCLUDED.expires_at,
        reason = EXCLUDED.reason;

    RETURN QUERY SELECT true, 'Permission granted successfully'::TEXT, v_permission_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp';

GRANT EXECUTE ON FUNCTION grant_user_permission TO authenticated;

COMMENT ON FUNCTION grant_user_permission IS 
'Grant or revoke a specific permission for a user';

-- ============================================================================
-- FUNCTION 4: remove_user_permission_override
-- ============================================================================
-- Remove a user permission override (restore to role default)

CREATE OR REPLACE FUNCTION remove_user_permission_override(
    p_user_id UUID,
    p_permission_code TEXT
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
    v_permission_id UUID;
    v_rows_deleted INT;
BEGIN
    -- Get permission ID
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found: ' || p_permission_code;
        RETURN;
    END IF;

    -- Delete the override
    DELETE FROM user_permissions
    WHERE user_id = p_user_id AND permission_id = v_permission_id;

    GET DIAGNOSTICS v_rows_deleted = ROW_COUNT;

    IF v_rows_deleted > 0 THEN
        RETURN QUERY SELECT true, 'Override removed successfully'::TEXT;
    ELSE
        RETURN QUERY SELECT false, 'No override found to remove'::TEXT;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_temp';

GRANT EXECUTE ON FUNCTION remove_user_permission_override TO authenticated;

COMMENT ON FUNCTION remove_user_permission_override IS 
'Remove user permission override, reverting to role default';

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Test 1: Check if all functions exist
SELECT 
    '✅ All 4 RPC Functions Created' as status,
    proname as function_name,
    pg_get_function_arguments(oid) as parameters
FROM pg_proc
WHERE proname IN (
    'get_user_permission_overrides',
    'get_all_permissions_list',
    'grant_user_permission',
    'remove_user_permission_override'
)
ORDER BY proname;

-- Test 2: Test get_all_permissions_list()
SELECT 
    '✅ get_all_permissions_list() Test' as status,
    COUNT(*) as total_permissions,
    COUNT(DISTINCT module) as total_modules
FROM get_all_permissions_list();

-- Test 3: Sample permissions
SELECT 
    '✅ Sample Permissions' as status,
    code,
    name,
    module
FROM get_all_permissions_list()
LIMIT 10;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅ ALL USER PERMISSION RPC FUNCTIONS APPLIED';
    RAISE NOTICE '========================================';
    RAISE NOTICE '1. get_user_permission_overrides() - Load user overrides';
    RAISE NOTICE '2. get_all_permissions_list() - Load permission dropdown';
    RAISE NOTICE '3. grant_user_permission() - Grant/revoke permission';
    RAISE NOTICE '4. remove_user_permission_override() - Remove override';
    RAISE NOTICE '';
    RAISE NOTICE 'NOW TEST IN UI:';
    RAISE NOTICE '1. Go to /user-management';
    RAISE NOTICE '2. Click <UserCog> icon next to any user';
    RAISE NOTICE '3. Dialog should open WITHOUT errors';
    RAISE NOTICE '4. Tab "Quyền hiện tại" - Shows overrides (may be 0)';
    RAISE NOTICE '5. Tab "Thêm quyền mới" - Dropdown loads permissions';
    RAISE NOTICE '========================================';
END;
$$;
