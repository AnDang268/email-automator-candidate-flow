-- Fix roles table schema if it exists with different structure

-- Check if roles table exists and drop it if it has wrong schema
DO $$ 
BEGIN
    -- Check if roles table exists but without 'code' column
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'roles'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'roles' AND column_name = 'code'
    ) THEN
        -- Drop existing table with wrong schema
        DROP TABLE IF EXISTS roles CASCADE;
        RAISE NOTICE 'Dropped existing roles table with incorrect schema';
    END IF;
END $$;

-- Create roles table with correct schema
CREATE TABLE IF NOT EXISTS roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text UNIQUE NOT NULL,
    name text NOT NULL,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Create permissions table if not exists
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

-- Create role_permissions junction table
CREATE TABLE IF NOT EXISTS role_permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now(),
    UNIQUE(role_id, permission_id)
);

-- Add role_code column to profiles if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role_code'
    ) THEN
        ALTER TABLE profiles ADD COLUMN role_code text;
        RAISE NOTICE 'Added role_code column to profiles table';
    END IF;
END $$;

-- Enable RLS
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;  
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for roles
DROP POLICY IF EXISTS "Admins can manage roles" ON roles;
CREATE POLICY "Admins can manage roles" ON roles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

DROP POLICY IF EXISTS "Users can read roles" ON roles;
CREATE POLICY "Users can read roles" ON roles 
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Create RLS policies for permissions
DROP POLICY IF EXISTS "Admins can manage permissions" ON permissions;
CREATE POLICY "Admins can manage permissions" ON permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

DROP POLICY IF EXISTS "Users can read permissions" ON permissions;
CREATE POLICY "Users can read permissions" ON permissions 
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Create RLS policies for role_permissions
DROP POLICY IF EXISTS "Admins can manage role permissions" ON role_permissions;
CREATE POLICY "Admins can manage role permissions" ON role_permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role_code IN ('super_admin', 'hr_admin')
        )
    );

DROP POLICY IF EXISTS "Users can read role permissions" ON role_permissions;
CREATE POLICY "Users can read role permissions" ON role_permissions 
    FOR SELECT USING (auth.uid() IS NOT NULL);

-- Insert default roles
INSERT INTO roles (code, name, description) VALUES 
('super_admin', 'Super Administrator', 'Full system access including Vote Show management'),
('hr_admin', 'HR Administrator', 'HR system and Vote Show management'),
('hr_staff', 'HR Staff', 'Limited HR operations'),
('user', 'Regular User', 'Basic access to Vote Show viewing'),
('vote_admin', 'Vote Show Administrator', 'Vote Show management only')
ON CONFLICT (code) DO NOTHING;

-- Insert default permissions
INSERT INTO permissions (code, name, description, module) VALUES 
-- HR Module
('hr_view_candidates', 'View Candidates', 'Can view candidate information', 'hr'),
('hr_add_candidates', 'Add Candidates', 'Can add new candidates', 'hr'),
('hr_edit_candidates', 'Edit Candidates', 'Can edit candidate information', 'hr'),
('hr_delete_candidates', 'Delete Candidates', 'Can delete candidates', 'hr'),
('hr_view_applications', 'View Applications', 'Can view job applications', 'hr'),
('hr_manage_applications', 'Manage Applications', 'Can manage application status', 'hr'),
('hr_view_users', 'View Users', 'Can view user accounts', 'hr'),
('hr_manage_users', 'Manage Users', 'Can manage user accounts and permissions', 'hr'),
('hr_admin', 'HR Administration', 'Full HR system administration', 'hr'),

-- Vote Show Module
('vote_show_view', 'View Vote Show', 'Can view vote show content', 'vote_show'),
('vote_show_admin', 'Vote Show Administration', 'Can manage vote show content', 'vote_show'),
('vote_show_judge', 'Vote Show Judge', 'Can participate as judge in voting', 'vote_show'),
('vote_show_manage', 'Manage Vote Show', 'Can manage vote show settings and data', 'vote_show'),

-- System Module  
('system_admin', 'System Administration', 'Full system administration access', 'system'),
('system_backup', 'System Backup', 'Can perform system backups', 'system'),
('system_settings', 'System Settings', 'Can modify system settings', 'system')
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

    -- HR Staff gets limited HR permissions
    INSERT INTO role_permissions (role_id, permission_id) 
    SELECT hr_staff_role_id, id FROM permissions 
    WHERE code IN ('hr_view_candidates', 'hr_view_applications', 'vote_show_view')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- User gets basic view permissions
    INSERT INTO role_permissions (role_id, permission_id) 
    SELECT user_role_id, id FROM permissions 
    WHERE code IN ('vote_show_view')
    ON CONFLICT (role_id, permission_id) DO NOTHING;

    -- Vote Admin gets Vote Show permissions
    INSERT INTO role_permissions (role_id, permission_id) 
    SELECT vote_admin_role_id, id FROM permissions 
    WHERE module = 'vote_show'
    ON CONFLICT (role_id, permission_id) DO NOTHING;
END $$;

-- Update existing users with role_codes based on their current roles
UPDATE profiles 
SET role_code = 
    CASE 
        WHEN role = 'admin' THEN 'hr_admin'
        WHEN role = 'super_admin' THEN 'super_admin'
        ELSE 'user'
    END
WHERE role_code IS NULL;

-- Add triggers for updated_at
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

-- Add comments
COMMENT ON TABLE roles IS 'System roles for permission management';
COMMENT ON TABLE permissions IS 'System permissions for granular access control';
COMMENT ON TABLE role_permissions IS 'Junction table mapping roles to permissions';

-- Create view for easy permission checking
CREATE OR REPLACE VIEW user_all_permissions AS
SELECT 
p.id as user_id,
p.email,
p.role_code,
r.name as role_name,
array_agg(DISTINCT perm.code) as permission_codes,
array_agg(DISTINCT perm.module) as permission_modules
FROM profiles p
LEFT JOIN roles r ON r.code = p.role_code
LEFT JOIN role_permissions rp ON rp.role_id = r.id  
LEFT JOIN permissions perm ON perm.id = rp.permission_id
WHERE p.is_active = true AND r.is_active = true AND perm.is_active = true
GROUP BY p.id, p.email, p.role_code, r.name;

COMMENT ON VIEW user_all_permissions IS 'Consolidated view of user permissions for easy checking';