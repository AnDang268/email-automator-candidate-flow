-- ============================================================================
-- Fix duplicate index error for user_permissions table
-- ============================================================================
-- Drop existing indexes if they exist, then recreate with IF NOT EXISTS

-- Drop existing indexes (if they exist)
DROP INDEX IF EXISTS idx_user_permissions_user;
DROP INDEX IF EXISTS idx_user_permissions_permission;
DROP INDEX IF EXISTS idx_user_permissions_expires;
DROP INDEX IF EXISTS idx_user_permissions_granted_by;

-- Recreate indexes with IF NOT EXISTS to prevent future conflicts
CREATE INDEX IF NOT EXISTS idx_user_permissions_user
ON user_permissions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_permissions_permission
ON user_permissions(permission_id);

CREATE INDEX IF NOT EXISTS idx_user_permissions_expires
ON user_permissions(expires_at)
WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_permissions_granted_by
ON user_permissions(granted_by);

-- Verify indexes
DO $$
DECLARE
    idx_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO idx_count
    FROM pg_indexes
    WHERE tablename = 'user_permissions';

    RAISE NOTICE '============================================';
    RAISE NOTICE '✅ Fixed user_permissions indexes';
    RAISE NOTICE '   Total indexes: %', idx_count;
    RAISE NOTICE '============================================';
END $$;
