-- Simple fix for roles table schema issue
-- This migration focuses only on fixing the roles table

-- First check if roles table exists with wrong schema and fix it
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
        -- Drop and recreate table with correct schema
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

-- Insert minimal roles needed for permission system
INSERT INTO roles (code, name, description) VALUES 
('super_admin', 'Super Administrator', 'Full system access'),
('hr_admin', 'HR Administrator', 'HR system management'),
('user', 'Regular User', 'Basic user access')
ON CONFLICT (code) DO NOTHING;

-- Add role_code column to profiles if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role_code'
    ) THEN
        ALTER TABLE profiles ADD COLUMN role_code text;
        RAISE NOTICE 'Added role_code column to profiles';
    END IF;
END $$;

-- Update existing users with role_codes based on current roles
UPDATE profiles 
SET role_code = 
    CASE 
        WHEN role = 'admin' THEN 'hr_admin'
        WHEN role = 'super_admin' THEN 'super_admin'
        ELSE 'user'
    END
WHERE role_code IS NULL;

-- Final notification
DO $$
BEGIN
    RAISE NOTICE 'Roles table setup completed successfully';
END $$;