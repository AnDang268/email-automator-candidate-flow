-- =============================================================================
-- Migration: Update handle_new_user trigger to set is_system_user = true
-- Purpose: When a user is created in auth.users, mark their profile as system user
-- =============================================================================

-- Update the handle_new_user function to include is_system_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, is_system_user)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name',
        true  -- Mark as system user (auth account)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.handle_new_user() IS 'Create user profile on auth.users insert - marks as system user';

-- Final notice
DO $$
BEGIN
    RAISE NOTICE '✅ Updated handle_new_user trigger to set is_system_user = true';
END $$;
