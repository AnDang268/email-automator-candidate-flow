-- ===========================================================================
-- 🔧 FIX EMAIL AUTO-SEND AND PERMISSION ERRORS
-- ===========================================================================
-- Run this script in Supabase SQL Editor to fix:
-- 1. Email auto-send issue (stuck in "Chờ gửi" status)
-- 2. Permission loading error "Không thể tải danh sách quyền có nhãn"
-- ===========================================================================

BEGIN;

-- ===========================================================================
-- DROP EXISTING FUNCTIONS (to avoid return type conflicts)
-- ===========================================================================
DROP FUNCTION IF EXISTS get_due_scheduled_emails(INTEGER);
DROP FUNCTION IF EXISTS update_email_send_status(UUID, BOOLEAN, TEXT);
DROP FUNCTION IF EXISTS set_nested_jsonb_value(JSONB, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS get_user_permissions_with_override(UUID);
DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP);
DROP FUNCTION IF EXISTS get_user_permission_overrides(UUID);
DROP FUNCTION IF EXISTS get_all_permissions_list();
DROP FUNCTION IF EXISTS remove_user_permission_override(UUID, TEXT);
DROP FUNCTION IF EXISTS get_permission_ui_config(TEXT);
DROP FUNCTION IF EXISTS bulk_grant_user_permissions(UUID, TEXT[], BOOLEAN, TEXT);

-- ===========================================================================
-- PART 1: FIX EMAIL AUTO-SEND - RPC FUNCTIONS FOR SERVER-SIDE WORKER
-- ===========================================================================

-- Function 1: Get due scheduled emails (with NULL retry_count fix)
CREATE OR REPLACE FUNCTION get_due_scheduled_emails(
    p_batch_size INTEGER DEFAULT 10
)
RETURNS TABLE(
    id UUID,
    entity_type VARCHAR,
    entity_id UUID,
    email_template_id UUID,
    scheduled_send_time TIMESTAMP WITH TIME ZONE,
    priority INTEGER,
    recipients TEXT[],
    subject TEXT,
    body_html TEXT,
    body_text TEXT,
    attachments TEXT[],
    retry_count INTEGER,
    status VARCHAR
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_max_retries INTEGER := 3;
BEGIN
    RETURN QUERY
    SELECT
        nq.id,
        nq.entity_type,
        nq.entity_id,
        nq.email_template_id,
        nq.scheduled_send_time,
        nq.priority,
        nq.recipients,
        nq.subject,
        nq.body_html,
        nq.body_text,
        nq.attachments,
        nq.retry_count,
        nq.status
    FROM notification_queue nq
    WHERE nq.status = 'PENDING'
    AND nq.scheduled_send_time <= NOW()
    -- CRITICAL FIX: Handle NULL retry_count (was causing emails to get stuck!)
    AND (nq.retry_count IS NULL OR nq.retry_count < v_max_retries)
    ORDER BY
        nq.priority ASC,  -- Lower number = higher priority
        nq.scheduled_send_time ASC
    LIMIT p_batch_size;
END;
$$;

GRANT EXECUTE ON FUNCTION get_due_scheduled_emails(INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_due_scheduled_emails(INTEGER) TO authenticated;

COMMENT ON FUNCTION get_due_scheduled_emails IS
'Get scheduled emails that are due to be sent. Handles NULL retry_count bug fix.';

-- Function 2: Update email send status
CREATE OR REPLACE FUNCTION update_email_send_status(
    p_email_id UUID,
    p_success BOOLEAN,
    p_error_message TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_current_retry_count INTEGER;
    v_max_retries INTEGER;
    v_new_status VARCHAR;
BEGIN
    -- Get current retry count and max retries
    SELECT
        COALESCE(retry_count, 0),
        COALESCE(max_retries, 3)
    INTO v_current_retry_count, v_max_retries
    FROM notification_queue
    WHERE id = p_email_id;

    -- Determine new status
    IF p_success THEN
        v_new_status := 'SENT';
    ELSIF v_current_retry_count + 1 >= v_max_retries THEN
        v_new_status := 'FAILED';
    ELSE
        v_new_status := 'PENDING';
    END IF;

    -- Update the record
    UPDATE notification_queue
    SET
        status = v_new_status,
        sent_at = CASE WHEN p_success THEN NOW() ELSE sent_at END,
        retry_count = COALESCE(retry_count, 0) + 1,
        error_message = p_error_message,
        updated_at = NOW()
    WHERE id = p_email_id;

    RETURN jsonb_build_object(
        'success', true,
        'email_id', p_email_id,
        'new_status', v_new_status,
        'retry_count', v_current_retry_count + 1
    );

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

GRANT EXECUTE ON FUNCTION update_email_send_status(UUID, BOOLEAN, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION update_email_send_status(UUID, BOOLEAN, TEXT) TO authenticated;

COMMENT ON FUNCTION update_email_send_status IS
'Update email send status after sending attempt';

-- ===========================================================================
-- PART 2: FIX PERMISSION ERRORS - RPC FUNCTIONS FOR USER PERMISSIONS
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

-- Function: Get user permissions with overrides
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

-- Function: Grant or revoke user permission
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

-- CRITICAL: Function to get user permission overrides (fixes the error!)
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

-- CRITICAL: Function to get all permissions list (fixes the error!)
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

COMMENT ON FUNCTION get_all_permissions_list IS 'Returns list of all active permissions ordered by module and level';

-- Function: Remove user permission override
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

-- Function: Get permission UI visibility config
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

-- Function: Bulk grant permissions to user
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

COMMIT;

-- ===========================================================================
-- VERIFICATION QUERIES
-- ===========================================================================

-- Check for stuck emails that should now be processed
SELECT
    COUNT(*) as stuck_emails_count,
    MIN(scheduled_send_time) as oldest_scheduled,
    MAX(scheduled_send_time) as newest_scheduled
FROM notification_queue
WHERE status = 'PENDING'
AND scheduled_send_time <= NOW()
AND (retry_count IS NULL OR retry_count < COALESCE(max_retries, 3));

-- Test get_due_scheduled_emails function
SELECT COUNT(*) as due_emails FROM get_due_scheduled_emails(5);

-- Test get_all_permissions_list function
SELECT COUNT(*) as total_permissions FROM get_all_permissions_list();

-- ===========================================================================
-- SUCCESS MESSAGE
-- ===========================================================================
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅ ALL FIXES APPLIED SUCCESSFULLY!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Email Auto-Send Fixes:';
    RAISE NOTICE '  ✅ get_due_scheduled_emails() - Handles NULL retry_count';
    RAISE NOTICE '  ✅ update_email_send_status() - Updates email status';
    RAISE NOTICE '';
    RAISE NOTICE 'Permission Management Fixes:';
    RAISE NOTICE '  ✅ get_user_permission_overrides() - List user overrides';
    RAISE NOTICE '  ✅ get_all_permissions_list() - List all permissions';
    RAISE NOTICE '  ✅ grant_user_permission() - Grant/revoke permissions';
    RAISE NOTICE '  ✅ remove_user_permission_override() - Remove overrides';
    RAISE NOTICE '  ✅ get_user_permissions_with_override() - Merged permissions';
    RAISE NOTICE '  ✅ bulk_grant_user_permissions() - Bulk operations';
    RAISE NOTICE '';
    RAISE NOTICE 'Next Steps:';
    RAISE NOTICE '  1. Refresh your browser to clear any cached errors';
    RAISE NOTICE '  2. Check HR Management page - emails should auto-send';
    RAISE NOTICE '  3. Check User Management - permissions should load';
    RAISE NOTICE '';
END $$;
