-- ===========================================================================
-- MIGRATION: User Permission RPC Functions
-- ===========================================================================
-- Creates RPC functions to manage and query user-level permissions
-- ===========================================================================

-- Helper function: Set nested JSONB value by dot-separated path
CREATE OR REPLACE FUNCTION set_nested_jsonb_value(
    target JSONB,
    path_string TEXT,
    value BOOLEAN
)
RETURNS JSONB AS $$
DECLARE
    parts TEXT[];
    current JSONB;
    i INTEGER;
BEGIN
    parts := string_to_array(path_string, '.');

    -- Build nested structure
    current := to_jsonb(value);
    FOR i IN REVERSE array_length(parts, 1)..2 LOOP
        current := jsonb_build_object(parts[i], current);
    END LOOP;

    -- Merge with target
    RETURN target || jsonb_build_object(parts[1], current);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ===========================================================================
-- Function: Get user permissions with overrides
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_user_permissions_with_override(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    role_perms JSONB;
    user_role_id UUID;
    result_perms JSONB;
    override_record RECORD;
BEGIN
    -- Get user's role
    SELECT role_id INTO user_role_id
    FROM profiles
    WHERE id = p_user_id;

    IF user_role_id IS NULL THEN
        RETURN '{}'::jsonb;
    END IF;

    -- Get role permissions (base permissions from role)
    SELECT get_role_permissions_relational(
        (SELECT code FROM roles WHERE id = user_role_id)
    ) INTO role_perms;

    result_perms := COALESCE(role_perms, '{}'::jsonb);

    -- Apply user-specific overrides (priority: user > role)
    FOR override_record IN
        SELECT
            p.path,
            up.granted
        FROM user_permissions up
        JOIN permissions p ON p.id = up.permission_id
        WHERE up.user_id = p_user_id
        AND (up.expires_at IS NULL OR up.expires_at > NOW())
    LOOP
        -- Set nested permission value
        result_perms := set_nested_jsonb_value(
            result_perms,
            override_record.path,
            override_record.granted
        );
    END LOOP;

    RETURN result_perms;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_user_permissions_with_override TO authenticated;

COMMENT ON FUNCTION get_user_permissions_with_override IS 'Returns user permissions with user-specific overrides applied. Priority: User override > Role permissions';

-- ===========================================================================
-- Function: Grant or revoke user permission
-- ===========================================================================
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
    -- Get current user
    v_granted_by := auth.uid();

    -- Check if target user exists
    SELECT EXISTS(SELECT 1 FROM profiles WHERE id = p_user_id) INTO v_user_exists;
    IF NOT v_user_exists THEN
        RETURN QUERY SELECT false, 'User not found', NULL::UUID;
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
            WHEN p_granted THEN 'Permission granted successfully'
            ELSE 'Permission revoked successfully'
        END,
        v_permission_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION grant_user_permission TO authenticated;

COMMENT ON FUNCTION grant_user_permission IS 'Grant or revoke permission for a specific user. granted=true means grant, granted=false means revoke (deny).';

-- ===========================================================================
-- Function: Get user permission overrides (list)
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
        u.email,
        up.granted_at,
        up.expires_at,
        up.reason,
        (up.expires_at IS NOT NULL AND up.expires_at < NOW()) as is_expired
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    LEFT JOIN auth.users u ON u.id = up.granted_by
    WHERE up.user_id = p_user_id
    ORDER BY up.granted_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_user_permission_overrides TO authenticated;

COMMENT ON FUNCTION get_user_permission_overrides IS 'Returns list of all permission overrides for a specific user';

-- ===========================================================================
-- Function: Remove user permission override
-- ===========================================================================
CREATE OR REPLACE FUNCTION remove_user_permission_override(
    p_user_id UUID,
    p_permission_code TEXT
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
    v_permission_id UUID;
    v_deleted INTEGER;
BEGIN
    -- Find permission
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found: ' || p_permission_code;
        RETURN;
    END IF;

    -- Delete override
    DELETE FROM user_permissions
    WHERE user_id = p_user_id
    AND permission_id = v_permission_id;

    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    IF v_deleted > 0 THEN
        RETURN QUERY SELECT true, 'Permission override removed successfully';
    ELSE
        RETURN QUERY SELECT false, 'No override found for this user and permission';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION remove_user_permission_override TO authenticated;

COMMENT ON FUNCTION remove_user_permission_override IS 'Remove a user permission override, falling back to role permissions';

-- ===========================================================================
-- Function: Get permission UI visibility config
-- ===========================================================================
CREATE OR REPLACE FUNCTION get_permission_ui_config(p_permission_path TEXT)
RETURNS JSONB AS $$
DECLARE
    ui_config JSONB;
BEGIN
    SELECT metadata->'ui_visibility' INTO ui_config
    FROM permissions
    WHERE path = p_permission_path
    AND is_active = true;

    -- Return default config if not found
    RETURN COALESCE(ui_config, '{
        "menu": true,
        "tab": true,
        "button": true,
        "always_hidden": false
    }'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_permission_ui_config TO authenticated;

COMMENT ON FUNCTION get_permission_ui_config IS 'Returns UI visibility configuration for a permission (menu, tab, button)';

-- ===========================================================================
-- Function: Bulk grant permissions to user
-- ===========================================================================
CREATE OR REPLACE FUNCTION bulk_grant_user_permissions(
    p_user_id UUID,
    p_permission_codes TEXT[],
    p_granted BOOLEAN DEFAULT true,
    p_reason TEXT DEFAULT NULL
)
RETURNS TABLE(
    total INTEGER,
    granted INTEGER,
    failed INTEGER,
    errors TEXT[]
) AS $$
DECLARE
    v_total INTEGER;
    v_granted INTEGER := 0;
    v_failed INTEGER := 0;
    v_errors TEXT[] := ARRAY[]::TEXT[];
    perm_code TEXT;
    grant_result RECORD;
BEGIN
    v_total := array_length(p_permission_codes, 1);

    FOREACH perm_code IN ARRAY p_permission_codes
    LOOP
        SELECT * INTO grant_result
        FROM grant_user_permission(p_user_id, perm_code, p_granted, p_reason);

        IF grant_result.success THEN
            v_granted := v_granted + 1;
        ELSE
            v_failed := v_failed + 1;
            v_errors := array_append(v_errors, perm_code || ': ' || grant_result.message);
        END IF;
    END LOOP;

    RETURN QUERY SELECT v_total, v_granted, v_failed, v_errors;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION bulk_grant_user_permissions TO authenticated;

COMMENT ON FUNCTION bulk_grant_user_permissions IS 'Grant or revoke multiple permissions for a user at once';

-- Success message
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'USER PERMISSION RPC FUNCTIONS CREATED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ set_nested_jsonb_value() - Helper for nested updates';
    RAISE NOTICE '✅ get_user_permissions_with_override() - Get merged permissions';
    RAISE NOTICE '✅ grant_user_permission() - Grant/revoke individual permission';
    RAISE NOTICE '✅ get_user_permission_overrides() - List user overrides';
    RAISE NOTICE '✅ remove_user_permission_override() - Remove override';
    RAISE NOTICE '✅ get_permission_ui_config() - Get UI visibility config';
    RAISE NOTICE '✅ bulk_grant_user_permissions() - Bulk operations';
    RAISE NOTICE '';
    RAISE NOTICE 'All functions granted to authenticated users';
    RAISE NOTICE '';
END $$;
