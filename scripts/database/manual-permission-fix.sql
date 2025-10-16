-- Manual Permission System Fix
-- Execute this SQL directly in Supabase SQL Editor if migration fails

-- 1. Ensure roles table has all required columns
ALTER TABLE roles ADD COLUMN IF NOT EXISTS role_code text;
ALTER TABLE roles ADD COLUMN IF NOT EXISTS role_name text;
ALTER TABLE roles ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '{}'::jsonb;

-- 2. Update existing roles to have proper structure
UPDATE roles SET 
    role_code = code,
    role_name = name
WHERE role_code IS NULL OR role_name IS NULL;

-- 3. Insert/Update basic roles with permissions
INSERT INTO roles (code, name, role_code, role_name, description, permissions, is_active) VALUES 
('super_admin', 'Super Administrator', 'super_admin', 'Super Administrator', 'Full system access', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": true},
    "applications": {"view": true, "add": true, "edit": true, "delete": true},
    "users": {"view": true, "add": true, "edit": true, "delete": true},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
    "reports": {"view": true, "add": true, "edit": true, "delete": true},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": true},
    "system": {"view": true, "add": true, "edit": true, "delete": true},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": true}
}'::jsonb, true),
('hr_admin', 'HR Administrator', 'hr_admin', 'HR Administrator', 'HR system management', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": false},
    "applications": {"view": true, "add": true, "edit": true, "delete": false},
    "users": {"view": true, "add": false, "edit": true, "delete": false},
    "email_templates": {"view": true, "add": true, "edit": true, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false},
    "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": false}
}'::jsonb, true),
('hr_staff', 'HR Staff', 'hr_staff', 'HR Staff', 'HR operations staff', '{
    "candidates": {"view": true, "add": true, "edit": true, "delete": false},
    "applications": {"view": true, "add": true, "edit": true, "delete": false},
    "users": {"view": true, "add": false, "edit": false, "delete": false},
    "email_templates": {"view": true, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false},
    "talent_pool": {"view": true, "add": true, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false}
}'::jsonb, true),
('user', 'Regular User', 'user', 'Regular User', 'Basic user access', '{
    "candidates": {"view": true, "add": false, "edit": false, "delete": false},
    "applications": {"view": true, "add": false, "edit": false, "delete": false},
    "users": {"view": false, "add": false, "edit": false, "delete": false},
    "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
    "reports": {"view": true, "add": false, "edit": false, "delete": false},
    "talent_pool": {"view": true, "add": false, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": false, "edit": false, "delete": false}
}'::jsonb, true),
('vote_admin', 'Vote Administrator', 'vote_admin', 'Vote Administrator', 'Vote Show management', '{
    "candidates": {"view": false, "add": false, "edit": false, "delete": false},
    "applications": {"view": false, "add": false, "edit": false, "delete": false},
    "users": {"view": false, "add": false, "edit": false, "delete": false},
    "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
    "reports": {"view": false, "add": false, "edit": false, "delete": false},
    "talent_pool": {"view": false, "add": false, "edit": false, "delete": false},
    "system": {"view": false, "add": false, "edit": false, "delete": false},
    "vote_show": {"view": true, "add": true, "edit": true, "delete": true}
}'::jsonb, true)
ON CONFLICT (code) DO UPDATE SET 
    role_code = EXCLUDED.role_code,
    role_name = EXCLUDED.role_name,
    permissions = EXCLUDED.permissions,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active;

-- 4. Fix profiles to have proper role_codes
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

-- 6. Create helpful indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role_code ON profiles(role_code);
CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);

-- Success message
SELECT 'Permission system setup completed successfully!' as result;