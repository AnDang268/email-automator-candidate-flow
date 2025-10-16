-- Fix roles table and add proper permission storage
-- This migration adds the permissions column to roles table

-- Add permissions column to roles table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='permissions') THEN
        ALTER TABLE roles ADD COLUMN permissions jsonb DEFAULT '{}'::jsonb;
    END IF;
END $$;

-- Update roles with proper permissions structure
UPDATE roles SET permissions = CASE 
    WHEN code = 'super_admin' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": true, "export": true, "import": true},
        "applications": {"view": true, "add": true, "edit": true, "delete": true, "status_change": true},
        "users": {"view": true, "add": true, "edit": true, "delete": true, "role_change": true},
        "email_templates": {"view": true, "add": true, "edit": true, "delete": true},
        "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": true},
        "talent_pool": {"view": true, "add": true, "edit": true, "delete": true},
        "system": {"view": true, "add": false, "edit": true, "delete": false, "backup": true, "settings": true},
        "vote_show": {"view": true, "add": true, "edit": true, "delete": true, "export": true}
    }'::jsonb
    WHEN code = 'hr_admin' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": true, "export": true, "import": true},
        "applications": {"view": true, "add": true, "edit": true, "delete": false, "status_change": true},
        "users": {"view": true, "add": true, "edit": true, "delete": false, "role_change": true},
        "email_templates": {"view": true, "add": true, "edit": true, "delete": false},
        "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": true},
        "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
        "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
        "vote_show": {"view": true, "add": true, "edit": true, "delete": true, "export": true}
    }'::jsonb
    WHEN code = 'hr_staff' THEN '{
        "candidates": {"view": true, "add": true, "edit": true, "delete": false, "export": true, "import": false},
        "applications": {"view": true, "add": true, "edit": true, "delete": false, "status_change": true},
        "users": {"view": false, "add": false, "edit": false, "delete": false, "role_change": false},
        "email_templates": {"view": true, "add": false, "edit": false, "delete": false},
        "email_logs": {"view": true, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": false},
        "talent_pool": {"view": true, "add": true, "edit": true, "delete": false},
        "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
        "vote_show": {"view": true, "add": false, "edit": false, "delete": false, "export": false}
    }'::jsonb
    WHEN code = 'vote_admin' THEN '{
        "candidates": {"view": false, "add": false, "edit": false, "delete": false, "export": false, "import": false},
        "applications": {"view": false, "add": false, "edit": false, "delete": false, "status_change": false},
        "users": {"view": false, "add": false, "edit": false, "delete": false, "role_change": false},
        "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
        "email_logs": {"view": false, "add": false, "edit": false, "delete": false},
        "reports": {"view": false, "add": false, "edit": false, "delete": false, "export": false},
        "talent_pool": {"view": false, "add": false, "edit": false, "delete": false},
        "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
        "vote_show": {"view": true, "add": true, "edit": true, "delete": true, "export": true}
    }'::jsonb
    WHEN code = 'user' THEN '{
        "candidates": {"view": true, "add": false, "edit": false, "delete": false, "export": false, "import": false},
        "applications": {"view": true, "add": false, "edit": false, "delete": false, "status_change": false},
        "users": {"view": false, "add": false, "edit": false, "delete": false, "role_change": false},
        "email_templates": {"view": false, "add": false, "edit": false, "delete": false},
        "email_logs": {"view": false, "add": false, "edit": false, "delete": false},
        "reports": {"view": true, "add": false, "edit": false, "delete": false, "export": false},
        "talent_pool": {"view": true, "add": false, "edit": false, "delete": false},
        "system": {"view": false, "add": false, "edit": false, "delete": false, "backup": false, "settings": false},
        "vote_show": {"view": true, "add": false, "edit": false, "delete": false, "export": false}
    }'::jsonb
    ELSE '{}'::jsonb
END
WHERE permissions IS NULL OR permissions = '{}'::jsonb;

-- Update existing users to have proper role_codes if they don't have them
UPDATE profiles SET role_code = CASE 
    WHEN role = 'admin' THEN 'hr_admin'
    WHEN role = 'hr_admin' THEN 'hr_admin'
    WHEN role = 'hr_staff' THEN 'hr_staff'
    WHEN role = 'super_admin' THEN 'super_admin'
    WHEN role = 'user' THEN 'user'
    ELSE 'user'
END WHERE role_code IS NULL OR role_code = '';

-- Ensure at least one super admin exists (the first admin user)
DO $$
DECLARE
    first_admin_id uuid;
BEGIN
    -- If no super_admin exists, promote the first admin
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE role_code = 'super_admin') THEN
        -- Get the first admin user ID
        SELECT id INTO first_admin_id 
        FROM profiles 
        WHERE role = 'admin' 
        ORDER BY created_at ASC 
        LIMIT 1;
        
        -- Update that user to super_admin
        IF first_admin_id IS NOT NULL THEN
            UPDATE profiles 
            SET role_code = 'super_admin', role = 'admin'
            WHERE id = first_admin_id;
        END IF;
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN roles.permissions IS 'JSON structure containing all permissions for this role';