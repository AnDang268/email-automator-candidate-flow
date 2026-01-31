-- ===========================================================================
-- 🏗️ USER PERMISSION SYSTEM SCHEMA TEMPLATE
-- ===========================================================================
-- This script sets up the database schema for a robust RBAC + specific override system.
-- Optimized for Supabase (PostgreSQL).
-- ===========================================================================

-- 1. ROLES TABLE
-- High-level groups (e.g., 'admin', 'editor', 'viewer')
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,  -- Immutable identifier for code (e.g. 'super_admin')
    name TEXT NOT NULL,         -- Display name
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. PERMISSIONS TABLE
-- Granular actions (e.g., 'users.view', 'reports.export')
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,  -- Unique code (e.g. 'users.view')
    name TEXT NOT NULL,         -- Display name
    module TEXT NOT NULL,       -- Grouping (e.g. 'users', 'system')
    path TEXT NOT NULL,         -- Hierarchical path (e.g. 'system.users.view')
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb, -- UI config (icon, label, visibility)
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ROLE PERMISSIONS (Default Access)
-- Mapping roles to their default permissions
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(role_id, permission_id)
);

-- 4. USER PERMISSIONS (Overrides)
-- Specific exceptions for individual users
CREATE TABLE IF NOT EXISTS user_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN NOT NULL DEFAULT true, -- true = GRANT, false = REVOKE
    granted_by UUID REFERENCES auth.users(id),
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,   -- For temporary access
    reason TEXT,
    UNIQUE(user_id, permission_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON user_permissions(user_id);

-- Enable RLS
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- ===========================================================================
-- 🛠️ HELPER FUNCTIONS (RPC)
-- ===========================================================================

-- Function 1: Get User Permissions (Resolved)
-- Merges Role defaults with User overrides
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS TABLE (
    permission_code TEXT,
    granted BOOLEAN,
    source TEXT -- 'role' or 'user_override'
) AS $$
BEGIN
    RETURN QUERY
    WITH role_perms AS (
        -- Get permissions from the user's role
        SELECT 
            p.code, 
            true as granted, 
            'role' as source
        FROM profiles u -- Assuming you have a profiles table linking users to roles
        JOIN role_permissions rp ON u.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE u.id = p_user_id
    ),
    user_overrides AS (
        -- Get specific user overrides
        SELECT 
            p.code, 
            up.granted, 
            'user_override' as source
        FROM user_permissions up
        JOIN permissions p ON up.permission_id = p.id
        WHERE up.user_id = p_user_id
        AND (up.expires_at IS NULL OR up.expires_at > NOW())
    )
    -- Merge logic: User overrides take precedence
    SELECT 
        COALESCE(uo.code, rp.code) as permission_code,
        COALESCE(uo.granted, rp.granted) as granted,
        COALESCE(uo.source, rp.source) as source
    FROM role_perms rp
    FULL OUTER JOIN user_overrides uo ON rp.code = uo.code
    WHERE COALESCE(uo.granted, rp.granted) = true; -- Only return effective 'true' permissions
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function 2: Grant/Revoke User Permission
CREATE OR REPLACE FUNCTION set_user_permission(
    p_user_id UUID,
    p_permission_code TEXT,
    p_granted BOOLEAN,
    p_reason TEXT DEFAULT NULL,
    p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_perm_id UUID;
    v_admin_id UUID := auth.uid();
BEGIN
    SELECT id INTO v_perm_id FROM permissions WHERE code = p_permission_code;
    
    IF v_perm_id IS NULL THEN
        RAISE EXCEPTION 'Permission code % not found', p_permission_code;
    END IF;

    INSERT INTO user_permissions (user_id, permission_id, granted, granted_by, reason, expires_at)
    VALUES (p_user_id, v_perm_id, p_granted, v_admin_id, p_reason, p_expires_at)
    ON CONFLICT (user_id, permission_id)
    DO UPDATE SET 
        granted = p_granted,
        granted_by = v_admin_id,
        granted_at = NOW(),
        reason = p_reason,
        expires_at = p_expires_at;
        
    RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
