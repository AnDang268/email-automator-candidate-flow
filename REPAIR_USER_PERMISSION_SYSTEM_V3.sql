-- ===========================================================================
-- 🔧 REPAIR USER PERMISSION SYSTEM V3 (Final Fix - Explicit Casting)
-- ===========================================================================
-- This script fixes "Structure of query does not match function result type"
-- by explicitly casting every column in return statements.
-- ===========================================================================

-- 1. Aggressive Clean Up
DROP FUNCTION IF EXISTS get_user_permission_overrides(UUID);
DROP FUNCTION IF EXISTS get_user_permission_overrides(TEXT);
DROP FUNCTION IF EXISTS get_all_permissions_list();

DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP);
DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP WITH TIME ZONE);
DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP WITHOUT TIME ZONE);

DROP FUNCTION IF EXISTS remove_user_permission_override(UUID, TEXT);

-- 2. Repair Functions with Explicit Casts

-- --- Function: get_user_permission_overrides ---
CREATE OR REPLACE FUNCTION get_user_permission_overrides(p_user_id UUID)
RETURNS TABLE(
    permission_code TEXT,
    permission_name TEXT,
    permission_path TEXT,
    granted BOOLEAN,
    granted_by_email TEXT,
    granted_at TIMESTAMP WITH TIME ZONE, -- Changed to TIMESTAMPTZ to match NOW()
    expires_at TIMESTAMP WITH TIME ZONE, -- Changed to TIMESTAMPTZ
    reason TEXT,
    is_expired BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.code::TEXT,
        p.name::TEXT,
        p.path::TEXT,
        up.granted::BOOLEAN,
        COALESCE(
            (SELECT email FROM auth.users WHERE id = up.granted_by),
            'Unknown'
        )::TEXT as granted_by_email,
        up.granted_at::TIMESTAMP WITH TIME ZONE,
        up.expires_at::TIMESTAMP WITH TIME ZONE,
        up.reason::TEXT,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW())::BOOLEAN as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;


-- --- Function: get_all_permissions_list ---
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
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id::UUID,
        p.code::TEXT,
        p.name::TEXT,
        p.path::TEXT,
        p.module::TEXT,
        p.level::INTEGER,
        p.parent_id::UUID,
        COALESCE(p.metadata, '{}'::jsonb)::JSONB,
        p.is_active::BOOLEAN
    FROM permissions p
    WHERE p.is_active = true
    ORDER BY
        p.module NULLS LAST,
        p.level,
        COALESCE((p.metadata->>'ui_order')::int, 9999),
        p.path;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;


-- --- Function: grant_user_permission ---
CREATE OR REPLACE FUNCTION grant_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN DEFAULT true,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL -- Changed to TIMESTAMPTZ
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
    v_permission_id UUID;
    v_current_user_id UUID;
BEGIN
    v_current_user_id := auth.uid();
    
    IF v_current_user_id IS NULL THEN
        RETURN QUERY SELECT false::BOOLEAN, 'Not authenticated'::TEXT;
        RETURN;
    END IF;

    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code AND is_active = true
    LIMIT 1;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false::BOOLEAN, 'Permission not found'::TEXT;
        RETURN;
    END IF;

    INSERT INTO user_permissions (
        user_id, permission_id, granted, granted_by, granted_at, expires_at, reason
    )
    VALUES (
        p_user_id, v_permission_id, p_granted, v_current_user_id, NOW(), p_expires_at, p_reason
    )
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET
        granted = p_granted,
        granted_by = v_current_user_id,
        granted_at = NOW(),
        expires_at = p_expires_at,
        reason = p_reason;

    IF p_granted THEN
        RETURN QUERY SELECT true::BOOLEAN, 'Permission granted successfully'::TEXT;
    ELSE
        RETURN QUERY SELECT true::BOOLEAN, 'Permission revoked successfully'::TEXT;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;


-- --- Function: remove_user_permission_override ---
CREATE OR REPLACE FUNCTION remove_user_permission_override(
    p_user_id UUID,
    p_permission_code TEXT
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
    v_permission_id UUID;
BEGIN
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code LIMIT 1;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false::BOOLEAN, 'Permission not found'::TEXT;
        RETURN;
    END IF;

    DELETE FROM user_permissions WHERE user_id = p_user_id AND permission_id = v_permission_id;

    IF FOUND THEN
        RETURN QUERY SELECT true::BOOLEAN, 'Permission override removed successfully'::TEXT;
    ELSE
        RETURN QUERY SELECT false::BOOLEAN, 'No permission override found'::TEXT;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION remove_user_permission_override(UUID, TEXT) TO authenticated;

SELECT 'Successfully repaired User Permission System V3' as result;
