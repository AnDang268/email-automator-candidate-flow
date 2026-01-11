-- ===========================================================================
-- FIX: Ambiguous column reference 'permission_id'
-- ERROR: 42P13: cannot change return type of existing function
-- SOLUTION: Drop function first
-- ===========================================================================

-- Drop existing function first because we are changing the return type (renaming output column)
DROP FUNCTION IF EXISTS grant_user_permission(uuid, text, boolean, text, timestamp without time zone);

-- Redefine grant_user_permission with un-ambiguous return column name
CREATE OR REPLACE FUNCTION grant_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN DEFAULT true,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP DEFAULT NULL
)
RETURNS TABLE(success BOOLEAN, message TEXT, granted_permission_id UUID) AS $$
DECLARE
    v_permission_id UUID;
    v_granted_by UUID;
    v_user_exists BOOLEAN;
BEGIN
    -- Get current user
    v_granted_by := auth.uid();

    -- Check if target user exists
    SELECT EXISTS(SELECT 1 FROM profiles WHERE id = p_user_id) INTO v_user_exists;
    IF NOT v_user_exists THEN
        RETURN QUERY SELECT false, 'User not found'::TEXT, NULL::UUID;
        RETURN;
    END IF;

    -- Find permission
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code
    AND is_active = true;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found: ' || p_permission_code, NULL::UUID;
        RETURN;
    END IF;

    -- Insert or update user permission
    INSERT INTO user_permissions (
        user_id, permission_id, granted, granted_by, reason, expires_at
    )
    VALUES (
        p_user_id, v_permission_id, p_granted, v_granted_by, p_reason, p_expires_at
    )
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET
        granted = p_granted,
        granted_by = v_granted_by,
        granted_at = NOW(),
        reason = COALESCE(p_reason, user_permissions.reason),
        expires_at = p_expires_at;

    RETURN QUERY SELECT
        true,
        CASE
            WHEN p_granted THEN 'Permission granted successfully'::TEXT
            ELSE 'Permission revoked successfully'::TEXT
        END,
        v_permission_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION grant_user_permission TO authenticated;

COMMENT ON FUNCTION grant_user_permission IS 'Grant or revoke permission for a specific user. granted=true means grant, granted=false means revoke (deny). Fixed ambiguous return column.';
