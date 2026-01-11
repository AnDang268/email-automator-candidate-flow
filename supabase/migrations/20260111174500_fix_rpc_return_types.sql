-- ===========================================================================
-- FIX: RPC Return Type Mismatch (Error 42804)
-- The function expects TEXT but auth.users.email is VARCHAR
-- ===========================================================================

DROP FUNCTION IF EXISTS get_user_permission_overrides(uuid);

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
        p.code::TEXT,
        p.name::TEXT,
        p.path::TEXT,
        up.granted,
        u.email::TEXT, -- Explicit cast to fix "character varying does not match text"
        up.granted_at,
        up.expires_at,
        up.reason::TEXT,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW()) as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    LEFT JOIN auth.users u ON u.id = up.granted_by
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_user_permission_overrides TO authenticated;

COMMENT ON FUNCTION get_user_permission_overrides IS 'Returns list of all permission overrides for a specific user. Fixed type casting.';
