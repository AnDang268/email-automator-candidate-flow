-- Ensure admin user has proper permissions
-- This migration ensures aandang0376435133@gmail.com has super_admin role

-- First, ensure the user exists in auth.users table and get their profile setup
DO $$
DECLARE
    admin_user_id uuid;
    admin_email text := 'aandang0376435133@gmail.com';
BEGIN
    -- Try to find the user by email in auth.users (read-only check)
    -- We can't insert into auth.users from SQL migration, but we can check profiles

    -- Get user ID from profiles table if exists
    SELECT id INTO admin_user_id
    FROM profiles
    WHERE email = admin_email
    LIMIT 1;

    IF admin_user_id IS NOT NULL THEN
        -- User exists in profiles, update their role
        RAISE NOTICE 'Found admin user in profiles: %', admin_user_id;

        -- Update user role to super_admin
        UPDATE profiles
        SET
            role = 'super_admin',
            role_code = 'super_admin',
            updated_at = NOW()
        WHERE id = admin_user_id;

        RAISE NOTICE 'Updated admin user role to super_admin';
    ELSE
        -- User not found in profiles table
        RAISE NOTICE 'Admin user % not found in profiles table', admin_email;
        RAISE NOTICE 'User needs to log in at least once to create profile';
    END IF;

    -- Also ensure any user with this email pattern gets super_admin role
    UPDATE profiles
    SET
        role = 'super_admin',
        role_code = 'super_admin',
        updated_at = NOW()
    WHERE email ILIKE '%aandang0376435133%'
    AND (role_code IS NULL OR role_code != 'super_admin');

    -- Log what we did
    RAISE NOTICE 'Ensured admin permissions for email pattern: %', admin_email;
END $$;

-- Also add a fallback: ensure any authenticated user can do basic operations
-- This is temporary debugging measure
DO $$
BEGIN
    -- Make sure all authenticated users have basic permissions while debugging
    RAISE NOTICE 'Setting up debugging permissions for authenticated users';

    -- We'll rely on the existing RLS policies that should allow authenticated users
    -- to perform basic operations
END $$;

-- Add comment about this migration
COMMENT ON SCHEMA public IS 'Admin user permissions ensured - migration 20250915010000';