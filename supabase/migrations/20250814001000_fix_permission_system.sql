-- Fix permission system issues
-- This migration fixes role codes and permissions structure

-- 1. Ensure roles table has permissions column and correct structure
ALTER TABLE roles ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '{}'::jsonb;

-- 2. Make sure the roles table has the correct schema
DO $$ 
BEGIN
    -- Fix column names if needed
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='code') AND 
       NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='role_code') THEN
        ALTER TABLE roles ADD COLUMN role_code text;
        UPDATE roles SET role_code = code WHERE role_code IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='name') AND 
       NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='role_name') THEN
        ALTER TABLE roles ADD COLUMN role_name text;
        UPDATE roles SET role_name = name WHERE role_name IS NULL;
    END IF;
END $$;

-- 3. Ensure we have basic roles
INSERT INTO roles (code, name, role_code, role_name, description, permissions, is_active) VALUES 
('super_admin', 'Super Administrator', 'super_admin', 'Super Administrator', 'Full system access', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": true, "export": true, "import": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": true, "status_change": true},
    "users": {"view": true, "add": true, "edit": true, "delete": true, "role_change": true},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
    "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": true},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": true},
    "system": {"view": true, "add": false, "edit": true, "delete": false, "backup": true, "settings": true},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": true, "export": true}
}'::jsonb, true),
('hr_admin', 'HR Administrator', 'hr_admin', 'HR Administrator', 'HR system management', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": false, "export": true, "import": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": false, "status_change": true},
    "users": {"view": true, "add": false, "edit": true, "delete": false, "role_change": false},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": false},
    "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": true},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": false, "export": true}
}'::jsonb, true),
('hr_staff', 'HR Staff', 'hr_staff', 'HR Staff', 'HR operations staff', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": false, "export": false, "import": false},
    "applications": {"view": true, "add": true, "edit": true, "delete": false, "status_change": true},
    "users": {"view": true, "add": false, "edit": false, "delete": false, "role_change": false},
    "email_templates": {"view": true, "add": false, "edit": false, "delete": false},
    "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": false},
    "talent_pool": {"view": true, "add": true, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false, "export": false}
}'::jsonb, true),
('user', 'Regular User', 'user', 'Regular User', 'Basic user access', '{
    "candidates": {"view": true, "add": false, "edit": false, "delete": false, "export": false, "import": false},
    "applications": {"view": true, "add": false, "edit": false, "delete": false, "status_change": false},
    "users": {"view": false, "add": false, "edit": false, "delete": false, "role_change": false},
    "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
    "email_logs": {"view": false, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": false},
    "talent_pool": {"view": true, "add": false, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false, "export": false}
}'::jsonb, true),
('vote_admin', 'Vote Administrator', 'vote_admin', 'Vote Administrator', 'Vote Show management', '{
    "candidates": {"view": false, "add": false, "edit": false, "delete": false, "export": false, "import": false},
    "applications": {"view": false, "add": false, "edit": false, "delete": false, "status_change": false},
    "users": {"view": false, "add": false, "edit": false, "delete": false, "role_change": false},
    "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
    "email_logs": {"view": false, "add": false, "edit": false, "delete": false},
    "reports": {"view": false, "add": false, "edit": false, "delete": false, "export": false},
    "talent_pool": {"view": false, "add": false, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": true, "export": true}
}'::jsonb, true)
ON CONFLICT (code) DO UPDATE SET 
    role_code = EXCLUDED.role_code,
    role_name = EXCLUDED.role_name,
    permissions = EXCLUDED.permissions,
    is_active = EXCLUDED.is_active;

-- 4. Fix profiles table to have proper role_codes
UPDATE profiles SET role_code = CASE 
    WHEN role = 'admin' THEN 'hr_admin'
    WHEN role = 'hr_admin' THEN 'hr_admin'
    WHEN role = 'hr_staff' THEN 'hr_staff'
    WHEN role = 'super_admin' THEN 'super_admin'
    WHEN role = 'user' THEN 'user'
    WHEN role IS NULL OR role = '' THEN 'user'
    ELSE 'user'
END WHERE role_code IS NULL OR role_code = '';

-- 5. Ensure at least one super admin exists
DO $$
DECLARE
    admin_count int;
    first_user_id uuid;
BEGIN
    SELECT COUNT(*) INTO admin_count FROM profiles WHERE role_code = 'super_admin';
    
    -- If no super admin exists, promote the first user
    IF admin_count = 0 THEN
        SELECT id INTO first_user_id FROM profiles ORDER BY created_at ASC LIMIT 1;
        
        IF first_user_id IS NOT NULL THEN
            UPDATE profiles 
            SET role_code = 'super_admin', role = 'admin'
            WHERE id = first_user_id;
            RAISE NOTICE 'Promoted first user to super_admin';
        END IF;
    END IF;
END $$;

-- 6. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_role_code ON profiles(role_code);
CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);
CREATE INDEX IF NOT EXISTS idx_roles_role_code ON roles(role_code);

-- 7. Add helpful comments
COMMENT ON COLUMN roles.permissions IS 'JSONB structure containing detailed permissions for this role';
COMMENT ON COLUMN profiles.role_code IS 'Role code linking to roles table';

-- 8. Insert missing roles if they don't exist
INSERT INTO roles (code, name, role_code, role_name, description, is_active) VALUES
('hr_manager', 'HR Manager', 'hr_manager', 'HR Manager', 'HR management role', true)
ON CONFLICT (code) DO NOTHING;

-- Success notification
DO $$
BEGIN
    RAISE NOTICE 'Permission system setup completed successfully';
END $$;