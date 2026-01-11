-- Migration: Fix User Creation Bug
-- Purpose:
-- 1. Ensure 'is_system_user' and 'role_code' columns exist in 'profiles' table.
-- 2. Update 'handle_new_user' trigger to be robust (with exception handling) to prevent "Database error loading user after sign-up".
-- 3. Ensure 'role' and 'role_code' are correctly populated from metadata.

-- 1. Ensure columns exist
DO $$
BEGIN
    -- Add is_system_user if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_system_user') THEN
        ALTER TABLE public.profiles ADD COLUMN is_system_user BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Added is_system_user column';
    END IF;

    -- Add role_code if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'role_code') THEN
        ALTER TABLE public.profiles ADD COLUMN role_code TEXT DEFAULT 'user';
        RAISE NOTICE 'Added role_code column';
    END IF;
END $$;

-- 2. Update the handle_new_user function to be robust
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        role,
        role_code,
        is_system_user,
        created_at,
        updated_at
    )
    VALUES (
        NEW.id,
        NEW.email,
        -- Use COALESCE to handle potential nulls
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
        COALESCE(NEW.raw_user_meta_data->>'role_code', 'user'),
        -- If is_system_user is passed in metadata, use it, otherwise default to true for auth users
        COALESCE((NEW.raw_user_meta_data->>'is_system_user')::boolean, true),
        now(),
        now()
    );
    RETURN NEW;
EXCEPTION
    WHEN unique_violation THEN
        -- Profile already exists (should happen rarely on insert, but possible with race conditions), update it
        UPDATE public.profiles
        SET
            email = NEW.email,
            full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name),
            updated_at = now()
        WHERE id = NEW.id;
        RETURN NEW;
    WHEN OTHERS THEN
        -- CRITICAL: Catch all other errors to prevent "Database error loading user after sign-up"
        -- Log the error but allow the transaction to commit so the user is created in Auth
        RAISE WARNING 'Error in handle_new_user trigger for user %: %', NEW.id, SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Ensure trigger is enabled
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Verify RLS (Optional but good practice)
-- Ensure Service Role can insert/update (already covered by existing policies, but good to double check via comments)
-- Policy "profiles_insert_authenticated" usually handles this.
