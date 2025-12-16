-- =============================================================================
-- Migration: Add is_system_user column to profiles table
-- Purpose: Distinguish between system users (accounts) and employees (HR data)
-- =============================================================================

-- Step 1: Add column to profiles table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'is_system_user'
    ) THEN
        ALTER TABLE profiles ADD COLUMN is_system_user BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Added is_system_user column to profiles table';
    END IF;
END $$;

-- Step 2: Mark existing profiles that have auth.users as system users
-- This ensures users with login credentials are marked as system users
UPDATE profiles
SET is_system_user = TRUE
WHERE id IN (SELECT id FROM auth.users)
AND is_system_user IS DISTINCT FROM TRUE;

-- Step 3: Add index for better query performance
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE tablename = 'profiles' AND indexname = 'idx_profiles_is_system_user'
    ) THEN
        CREATE INDEX idx_profiles_is_system_user ON profiles(is_system_user);
        RAISE NOTICE 'Created index on is_system_user column';
    END IF;
END $$;

-- Step 4: Add comment
COMMENT ON COLUMN profiles.is_system_user IS 'TRUE for system users (auth accounts), FALSE for employees (HR data only)';

-- Step 5: Final notice
DO $$
BEGIN
    RAISE NOTICE '✅ Migration completed: is_system_user column added and existing users marked';
END $$;
