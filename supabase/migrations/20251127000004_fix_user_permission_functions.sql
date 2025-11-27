-- Fix user permission RPC functions
-- Issue: Functions can't access auth.users due to search_path restriction

-- ===========================================================================
-- Fix: get_user_permission_overrides
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_user_permission_overrides(p_user_id UUID)
RETURNS TABLE(
    permission_code TEXT,
    permission_name TEXT,
    permission_path TEXT,
    granted BOOLEAN,
    granted_by_email TEXT,
    granted_at TIMESTAMP,
    expires_at TIMESTAMP,
    reason TEXT,
    is_expired BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.code,
        p.name,
        p.path,
        up.granted,
        COALESCE(
            (SELECT email FROM auth.users WHERE id = up.granted_by),
            'Unknown'
        ) as granted_by_email,
        up.granted_at,
        up.expires_at,
        up.reason,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW()) as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp';

GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;

COMMENT ON FUNCTION get_user_permission_overrides IS
'Returns list of all permission overrides for a specific user. Fixed to access auth schema.';

-- ===========================================================================
-- Also fix: get_all_permissions_list to ensure it works
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_all_permissions_list()
RETURNS TABLE(
    id UUID,
    code TEXT,
    name TEXT,
    path TEXT,
    module TEXT,
    level INTEGER,
    parent_id UUID,
    metadata JSONB,
    is_active BOOLEAN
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
        p.module,
        p.level,
        p.parent_id,
        COALESCE(p.metadata, '{}'::jsonb) as metadata,
        p.is_active
    FROM permissions p
    WHERE p.is_active = true
    ORDER BY
        p.module NULLS LAST,
        p.level,
        COALESCE((p.metadata->>'ui_order')::int, 9999),
        p.path;
END;
$$;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

-- ===========================================================================
-- Verify functions work
-- ===========================================================================
DO $$
DECLARE
    perm_count INTEGER;
    test_user_id UUID;
BEGIN
    RAISE NOTICE '=== Testing Fixed Functions ===';

    -- Test get_all_permissions_list
    BEGIN
        SELECT COUNT(*) INTO perm_count
        FROM get_all_permissions_list();
        RAISE NOTICE '✅ get_all_permissions_list() works - returned % permissions', perm_count;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ get_all_permissions_list() failed: %', SQLERRM;
    END;

    -- Test get_user_permission_overrides (with a valid user if exists)
    BEGIN
        SELECT id INTO test_user_id
        FROM profiles
        LIMIT 1;

        IF test_user_id IS NOT NULL THEN
            SELECT COUNT(*) INTO perm_count
            FROM get_user_permission_overrides(test_user_id);
            RAISE NOTICE '✅ get_user_permission_overrides() works - returned % overrides', perm_count;
        ELSE
            RAISE NOTICE '⚠️  No users found to test get_user_permission_overrides()';
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ get_user_permission_overrides() failed: %', SQLERRM;
    END;

    RAISE NOTICE '';
    RAISE NOTICE '=== Fix Complete ===';
END $$;
