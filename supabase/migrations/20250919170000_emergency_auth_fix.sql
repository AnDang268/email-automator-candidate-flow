-- ==========================================================================
-- EMERGENCY AUTH FIX: Force enable all necessary policies for authentication
-- ==========================================================================

-- 1. FORCE enable RLS on profiles (in case previous migration failed)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Drop all existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.profiles;

-- 3. Create comprehensive policies for authentication
CREATE POLICY "auth_users_read_own_profile" ON public.profiles
    FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "auth_users_update_own_profile" ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "auth_users_insert_own_profile" ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id);

-- 4. Grant all necessary permissions
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO anon;

-- 5. Ensure auth schema access
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT USAGE ON SCHEMA auth TO anon;

-- 6. Add debugging info
INSERT INTO public.system_logs (message, level, created_at)
VALUES ('Emergency auth fix applied - RLS enabled on profiles', 'INFO', NOW())
ON CONFLICT DO NOTHING;