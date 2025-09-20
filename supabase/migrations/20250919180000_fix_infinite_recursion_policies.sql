-- ==========================================================================
-- CRITICAL FIX: Remove infinite recursion in profiles RLS policies
-- ==========================================================================

-- 1. DROP ALL existing policies to clean slate
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_read_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_insert_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.profiles;

-- 2. Ensure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Create SIMPLE, non-recursive policies
CREATE POLICY "profiles_select_own" ON public.profiles
    FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id);

-- 4. Grant necessary permissions
GRANT SELECT, UPDATE, INSERT ON public.profiles TO authenticated;

-- 5. Add logging for debugging
INSERT INTO public.system_logs (message, level, created_at)
VALUES ('Fixed infinite recursion in profiles RLS policies', 'INFO', NOW())
ON CONFLICT DO NOTHING;