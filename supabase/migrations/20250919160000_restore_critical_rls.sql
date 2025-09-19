-- ==========================================================================
-- CRITICAL FIX: Restore Row Level Security on profiles table
-- ==========================================================================
-- This migration was accidentally deleted but is essential for authentication

-- 1. Enable RLS on profiles table (CRITICAL - authentication depends on this)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Ensure profiles policies exist for authentication
DO $$
BEGIN
    -- Check if policies exist, create if missing
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'profiles' AND policyname = 'Users can view own profile'
    ) THEN
        CREATE POLICY "Users can view own profile" ON public.profiles
            FOR SELECT USING (auth.uid() = id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'profiles' AND policyname = 'Users can update own profile'
    ) THEN
        CREATE POLICY "Users can update own profile" ON public.profiles
            FOR UPDATE USING (auth.uid() = id);
    END IF;
END $$;

-- 3. Grant necessary permissions
GRANT SELECT, UPDATE ON public.profiles TO authenticated;

-- 4. Add comment for future reference
COMMENT ON TABLE public.profiles IS 'User profiles with RLS enabled for authentication security';