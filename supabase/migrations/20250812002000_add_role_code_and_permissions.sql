-- Migration: Add role_code and permission system for Vote Show
-- This ensures backward compatibility and proper permission structure

-- 1. Add role_code column to profiles table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='role_code') THEN
        ALTER TABLE profiles ADD COLUMN role_code text;
    END IF;
END $$;

-- 2. Create roles table for centralized role management
CREATE TABLE IF NOT EXISTS roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 3. Create permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    description text,
    module text NOT NULL, -- 'hr', 'vote_show', 'system', etc.
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 4. Create role_permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now(),
    UNIQUE(role_id, permission_id)
);

-- 5. Create user_permissions table for individual user overrides
CREATE TABLE IF NOT EXISTS user_permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
    granted boolean DEFAULT true, -- true = grant, false = deny
    granted_by uuid REFERENCES profiles(id),
    granted_at timestamptz DEFAULT now(),
    expires_at timestamptz,
    created_at timestamptz DEFAULT now(),
    UNIQUE(user_id, permission_id)
);

-- Enable RLS on all permission tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Only admins can manage permissions
DROP POLICY IF EXISTS "Admins can manage roles" ON roles;
CREATE POLICY "Admins can manage roles" ON roles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
        )
    );

DROP POLICY IF EXISTS "Admins can manage permissions" ON permissions;
CREATE POLICY "Admins can manage permissions" ON permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
        )
    );

DROP POLICY IF EXISTS "Admins can manage role_permissions" ON role_permissions;
CREATE POLICY "Admins can manage role_permissions" ON role_permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
        )
    );

DROP POLICY IF EXISTS "Admins can manage user_permissions" ON user_permissions;
CREATE POLICY "Admins can manage user_permissions" ON user_permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
        )
    );

-- All users can read permissions for self-checking
DROP POLICY IF EXISTS "Users can read roles" ON roles;
CREATE POLICY "Users can read roles" ON roles FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can read permissions" ON permissions;
CREATE POLICY "Users can read permissions" ON permissions FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can read role_permissions" ON role_permissions;
CREATE POLICY "Users can read role_permissions" ON role_permissions FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can read user_permissions" ON user_permissions;
CREATE POLICY "Users can read user_permissions" ON user_permissions FOR SELECT USING (auth.uid() IS NOT NULL);

-- Insert default roles
INSERT INTO roles (code, name, description) VALUES 
('super_admin', 'Super Administrator', 'Full system access including Vote Show management'),
('hr_admin', 'HR Administrator', 'HR system and Vote Show management'),
('hr_staff', 'HR Staff', 'Limited HR operations'),
('user', 'Regular User', 'Basic access to Vote Show viewing'),
('vote_admin', 'Vote Show Administrator', 'Vote Show management only')
ON CONFLICT (code) DO NOTHING;

-- Insert default permissions for Vote Show
INSERT INTO permissions (code, name, description, module) VALUES 
-- Vote Show Permissions
('vote_show_access', 'Access Vote Show', 'Can view Vote Show dashboard and results', 'vote_show'),
('vote_show_manage', 'Manage Vote Show', 'Can manage acts, judges, and scoring criteria', 'vote_show'),
('vote_show_admin', 'Vote Show Administration', 'Full Vote Show administration including settings', 'vote_show'),
('vote_show_judge', 'Judge Scoring', 'Can score acts as a judge', 'vote_show'),
('vote_show_export', 'Export Vote Data', 'Can export Vote Show results and data', 'vote_show'),

-- HR System Permissions (for compatibility)
('hr_access', 'Access HR System', 'Can view HR dashboard', 'hr'),
('hr_manage_candidates', 'Manage Candidates', 'Can add/edit candidates', 'hr'),
('hr_manage_applications', 'Manage Applications', 'Can manage job applications', 'hr'),
('hr_admin', 'HR Administration', 'Full HR system administration', 'hr'),

-- System Permissions
('system_admin', 'System Administration', 'Full system administration', 'system'),
('user_management', 'User Management', 'Can manage users and permissions', 'system')
ON CONFLICT (code) DO NOTHING;

-- Assign permissions to roles
DO $$
DECLARE
    super_admin_role_id uuid;
    hr_admin_role_id uuid;
    hr_staff_role_id uuid;
    user_role_id uuid;
    vote_admin_role_id uuid;
BEGIN
    -- Get role IDs
    SELECT id INTO super_admin_role_id FROM roles WHERE code = 'super_admin';
    SELECT id INTO hr_admin_role_id FROM roles WHERE code = 'hr_admin';
    SELECT id INTO hr_staff_role_id FROM roles WHERE code = 'hr_staff';
    SELECT id INTO user_role_id FROM roles WHERE code = 'user';
    SELECT id INTO vote_admin_role_id FROM roles WHERE code = 'vote_admin';

    -- Super Admin gets all permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT super_admin_role_id, id FROM permissions
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- HR Admin gets HR and Vote Show permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT hr_admin_role_id, id FROM permissions 
    WHERE module IN ('hr', 'vote_show')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- HR Staff gets basic HR permissions
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT hr_staff_role_id, id FROM permissions 
    WHERE code IN ('hr_access', 'hr_manage_candidates', 'hr_manage_applications', 'vote_show_access')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- Regular User gets basic access
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT user_role_id, id FROM permissions 
    WHERE code IN ('vote_show_access')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- Vote Admin gets Vote Show permissions only
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT vote_admin_role_id, id FROM permissions 
    WHERE module = 'vote_show'
    ON CONFLICT (role_id, permission_id) DO NOTHING;
END $$;

-- Update existing users with role_codes based on their current roles
UPDATE profiles SET role_code = CASE 
    WHEN role = 'admin' THEN 'hr_admin'
    WHEN role = 'hr_admin' THEN 'hr_admin'
    WHEN role = 'hr_staff' THEN 'hr_staff'
    WHEN role = 'user' THEN 'user'
    ELSE 'user'
END WHERE role_code IS NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role_code ON profiles(role_code);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user_id ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_permission_id ON user_permissions(permission_id);

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_roles_updated_at ON roles;
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_permissions_updated_at ON permissions;
CREATE TRIGGER update_permissions_updated_at BEFORE UPDATE ON permissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add helpful comments
COMMENT ON TABLE roles IS 'System roles for permission management';
COMMENT ON TABLE permissions IS 'Available permissions in the system';
COMMENT ON TABLE role_permissions IS 'Junction table for role-permission relationships';
COMMENT ON TABLE user_permissions IS 'Individual user permission overrides';
COMMENT ON COLUMN profiles.role_code IS 'Structured role code for permission system';

-- Create view for easy permission checking
CREATE OR REPLACE VIEW user_all_permissions AS
SELECT DISTINCT
    p.id as user_id,
    p.email,
    p.role,
    p.role_code,
    perm.code as permission_code,
    perm.name as permission_name,
    perm.module,
    CASE 
        WHEN up.granted IS NOT NULL THEN up.granted
        ELSE true
    END as has_permission,
    CASE
        WHEN up.id IS NOT NULL THEN 'user_override'
        ELSE 'role_based'
    END as permission_source
FROM profiles p
LEFT JOIN roles r ON r.code = p.role_code
LEFT JOIN role_permissions rp ON rp.role_id = r.id
LEFT JOIN permissions perm ON perm.id = rp.permission_id
LEFT JOIN user_permissions up ON up.user_id = p.id AND up.permission_id = perm.id
WHERE p.is_active = true AND (perm.is_active = true OR perm.is_active IS NULL);

COMMENT ON VIEW user_all_permissions IS 'Comprehensive view of all user permissions including role-based and individual overrides';