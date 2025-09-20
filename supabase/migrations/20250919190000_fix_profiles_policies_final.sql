-- ==========================================================================
-- FINAL FIX: Remove infinite recursion in profiles RLS policies (SIMPLIFIED)
-- ==========================================================================

-- 1. DISABLE RLS temporarily to clean up
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- 2. DROP ALL existing policies completely
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_read_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "auth_users_insert_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;

-- 3. Re-enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Create ULTRA-SIMPLE policies that cannot cause recursion
CREATE POLICY "simple_select" ON public.profiles
    FOR SELECT
    USING (id = auth.uid());

CREATE POLICY "simple_update" ON public.profiles
    FOR UPDATE
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

CREATE POLICY "simple_insert" ON public.profiles
    FOR INSERT
    WITH CHECK (id = auth.uid());

-- 5. Grant permissions (without logging since system_logs doesn't exist)
GRANT SELECT, UPDATE, INSERT ON public.profiles TO authenticated;
GRANT SELECT, UPDATE, INSERT ON public.profiles TO anon;