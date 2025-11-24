-- ===========================================================================
-- MIGRATION: User-Level Permission Overrides
-- ===========================================================================
-- Creates user_permissions table for individual user permission overrides
-- Priority: User permissions > Role permissions
-- ===========================================================================

-- Create user_permissions table
CREATE TABLE IF NOT EXISTS user_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN NOT NULL DEFAULT true,  -- true = grant, false = revoke
    granted_by UUID REFERENCES auth.users(id),
    granted_at TIMESTAMP DEFAULT NOW(),
    reason TEXT,  -- Why this override was applied
    expires_at TIMESTAMP,  -- Optional expiry for temporary permissions
    metadata JSONB DEFAULT '{}'::jsonb,  -- Additional metadata
    UNIQUE(user_id, permission_id)
);

-- Create indexes for performance
CREATE INDEX idx_user_permissions_user ON user_permissions(user_id);
CREATE INDEX idx_user_permissions_permission ON user_permissions(permission_id);
CREATE INDEX idx_user_permissions_expires ON user_permissions(expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX idx_user_permissions_granted_by ON user_permissions(granted_by);

-- Add comment
COMMENT ON TABLE user_permissions IS 'User-specific permission overrides. Takes precedence over role permissions.';
COMMENT ON COLUMN user_permissions.granted IS 'true = grant permission, false = explicitly revoke (deny)';
COMMENT ON COLUMN user_permissions.expires_at IS 'Optional expiry date. After expiry, falls back to role permissions.';

-- Enable RLS
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own permission overrides
CREATE POLICY "Users can view own permission overrides"
ON user_permissions FOR SELECT
USING (user_id = auth.uid());

-- RLS Policy: Only service_role can manage user permissions
-- This is managed via backend RPC functions with proper authorization
-- Regular users cannot directly INSERT/UPDATE/DELETE user_permissions
CREATE POLICY "Service role can manage user permissions"
ON user_permissions FOR ALL
USING (auth.jwt()->>'role' = 'service_role');

COMMENT ON POLICY "Service role can manage user permissions" ON user_permissions IS
'Management is done via RPC functions which have SECURITY DEFINER and proper authorization checks';

-- Create function to clean up expired permissions
CREATE OR REPLACE FUNCTION cleanup_expired_user_permissions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM user_permissions
    WHERE expires_at IS NOT NULL
    AND expires_at < NOW();

    GET DIAGNOSTICS deleted_count = ROW_COUNT;

    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION cleanup_expired_user_permissions IS 'Removes expired user permission overrides. Run daily via cron.';

-- Grant permissions
GRANT SELECT ON user_permissions TO authenticated;
GRANT ALL ON user_permissions TO service_role;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '==========================================';
    RAISE NOTICE 'USER PERMISSIONS TABLE CREATED';
    RAISE NOTICE '==========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Table: user_permissions';
    RAISE NOTICE '✅ Indexes: 4 (user_id, permission_id, expires_at, granted_by)';
    RAISE NOTICE '✅ RLS: Enabled with 2 policies';
    RAISE NOTICE '✅ Function: cleanup_expired_user_permissions()';
    RAISE NOTICE '';
    RAISE NOTICE 'FEATURES:';
    RAISE NOTICE '- User-level permission overrides';
    RAISE NOTICE '- Grant/revoke individual permissions';
    RAISE NOTICE '- Temporary permissions with expiry';
    RAISE NOTICE '- Audit trail (granted_by, granted_at, reason)';
    RAISE NOTICE '- Priority: User > Role > Default';
    RAISE NOTICE '';
END $$;
