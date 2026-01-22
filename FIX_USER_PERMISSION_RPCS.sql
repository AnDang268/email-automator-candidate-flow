-- ===========================================================================
-- 🔧 FIX USER PERMISSION RPC FUNCTIONS
-- ===========================================================================
-- This script creates/fixes the RPC functions needed for user permission management
-- Compatible with: Supabase SQL Editor
-- ===========================================================================

-- Ensure user_permissions table exists
CREATE TABLE IF NOT EXISTS user_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN NOT NULL DEFAULT true,
    granted_by UUID REFERENCES auth.users(id),
    granted_at TIMESTAMP NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP,
    reason TEXT,
    UNIQUE(user_id, permission_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_permissions_user_id ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_permission_id ON user_permissions(permission_id);

-- Enable RLS
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own permission overrides" ON user_permissions;
DROP POLICY IF EXISTS "Super admin can manage all user permissions" ON user_permissions;

-- RLS Policy: Users can view their own permissions
CREATE POLICY "Users can view own permission overrides"
    ON user_permissions FOR SELECT
    USING (auth.uid() = user_id);

-- RLS Policy: Only super_admin can manage user permissions
CREATE POLICY "Super admin can manage all user permissions"
    ON user_permissions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles p
            WHERE p.id = auth.uid()
            AND p.role_code = 'super_admin'
        )
    );

-- Function 1: Get user permission overrides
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

-- Grant access
GRANT EXECUTE ON FUNCTION get_user_permission_overrides(UUID) TO authenticated;

-- Drop function first to allow return type changes
DROP FUNCTION IF EXISTS get_all_permissions_list();

-- Function 2: Get all permissions list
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

-- Grant access
GRANT EXECUTE ON FUNCTION get_all_permissions_list() TO authenticated;

-- Drop existing function if signature is different
DROP FUNCTION IF EXISTS grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP);

-- Function 3: Grant user permission
CREATE OR REPLACE FUNCTION grant_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP DEFAULT NULL
)
RETURNS TABLE(
    success BOOLEAN,
    message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $$
DECLARE
    v_permission_id UUID;
    v_current_user_id UUID;
BEGIN
    -- Get current user (who is granting the permission)
    v_current_user_id := auth.uid();

    IF v_current_user_id IS NULL THEN
        RETURN QUERY SELECT false, 'Not authenticated'::TEXT;
        RETURN;
    END IF;

    -- Get permission ID
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code
    AND is_active = true
    LIMIT 1;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found'::TEXT;
        RETURN;
    END IF;

    -- Insert or update user permission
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
        v_current_user_id,
        NOW(),
        p_expires_at,
        p_reason
    )
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET
        granted = p_granted,
        granted_by = v_current_user_id,
        granted_at = NOW(),
        expires_at = p_expires_at,
        reason = p_reason;

    IF p_granted THEN
        RETURN QUERY SELECT true, 'Permission granted successfully'::TEXT;
    ELSE
        RETURN QUERY SELECT true, 'Permission revoked successfully'::TEXT;
    END IF;
END;
$$;

-- Grant access
GRANT EXECUTE ON FUNCTION grant_user_permission(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMP) TO authenticated;

-- Drop existing function if signature is different
DROP FUNCTION IF EXISTS remove_user_permission_override(UUID, TEXT);

-- Function 4: Remove user permission override
CREATE OR REPLACE FUNCTION remove_user_permission_override(
    p_user_id UUID,
    p_permission_code TEXT
)
RETURNS TABLE(
    success BOOLEAN,
    message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_permission_id UUID;
    v_deleted_count INTEGER;
BEGIN
    -- Get permission ID
    SELECT id INTO v_permission_id
    FROM permissions
    WHERE code = p_permission_code
    LIMIT 1;

    IF v_permission_id IS NULL THEN
        RETURN QUERY SELECT false, 'Permission not found'::TEXT;
        RETURN;
    END IF;

    -- Delete the override
    DELETE FROM user_permissions
    WHERE user_id = p_user_id
    AND permission_id = v_permission_id;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    IF v_deleted_count > 0 THEN
        RETURN QUERY SELECT true, 'Permission override removed successfully'::TEXT;
    ELSE
        RETURN QUERY SELECT false, 'No permission override found to remove'::TEXT;
    END IF;
END;
$$;

-- Grant access
GRANT EXECUTE ON FUNCTION remove_user_permission_override(UUID, TEXT) TO authenticated;

-- Verify: Test the functions
SELECT 'Testing get_all_permissions_list...' as status;
SELECT COUNT(*) as permission_count FROM get_all_permissions_list();

SELECT 'RPC functions created successfully!' as status;
