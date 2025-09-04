-- Fix Auth and RLS Issues
-- This script diagnoses and fixes common authentication and RLS policy problems

-- 1. Check if auth schema exists and is properly configured
SELECT 
    schemaname, 
    tablename, 
    tableowner 
FROM pg_tables 
WHERE schemaname = 'auth' 
ORDER BY tablename;

-- 2. Check current user authentication status
SELECT 
    'Current user ID:' as info, 
    auth.uid()::text as value
UNION ALL
SELECT 
    'Current role:' as info, 
    current_user as value
UNION ALL
SELECT 
    'JWT role:' as info, 
    COALESCE(auth.jwt() ->> 'role', 'null') as value;

-- 3. Check profiles table and RLS policies
SELECT 
    schemaname, 
    tablename, 
    rowsecurity 
FROM pg_tables 
WHERE tablename = 'profiles';

-- List current RLS policies on profiles table
SELECT 
    pol.polname as policy_name,
    pol.polcmd as command,
    pg_get_expr(pol.polqual, pol.polrelid) as using_expression,
    pg_get_expr(pol.polwithcheck, pol.polrelid) as with_check_expression
FROM pg_policy pol
JOIN pg_class pc ON pol.polrelid = pc.oid
JOIN pg_namespace pn ON pc.relnamespace = pn.oid
WHERE pn.nspname = 'public' 
  AND pc.relname = 'profiles';

-- 4. Ensure basic profiles table exists and has proper structure
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role TEXT DEFAULT 'user',
    role_code TEXT DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 5. Drop potentially problematic policies
DROP POLICY IF EXISTS "profiles_authenticated_read" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;  
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_full_access" ON public.profiles;

-- 6. Create simple, non-recursive RLS policies for profiles
CREATE POLICY "profiles_select_authenticated" 
ON public.profiles FOR SELECT 
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Authenticated users can read all profiles (needed for user management)
    auth.uid() IS NOT NULL
);

CREATE POLICY "profiles_insert_authenticated" 
ON public.profiles FOR INSERT 
WITH CHECK (
    -- Service role can insert
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can insert their own profile
    auth.uid() = id
);

CREATE POLICY "profiles_update_own_or_admin" 
ON public.profiles FOR UPDATE 
USING (
    -- Service role can update
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can update their own profile
    auth.uid() = id
)
WITH CHECK (
    -- Service role can update
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can update their own profile
    auth.uid() = id
);

-- 7. Create a trigger to automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, role_code)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', new.email),
        COALESCE(new.raw_user_meta_data->>'role', 'user'),
        COALESCE(new.raw_user_meta_data->>'role_code', 'user')
    );
    RETURN new;
EXCEPTION
    WHEN unique_violation THEN
        -- Profile already exists, update it instead
        UPDATE public.profiles 
        SET 
            email = new.email,
            full_name = COALESCE(new.raw_user_meta_data->>'full_name', full_name),
            updated_at = now()
        WHERE id = new.id;
        RETURN new;
    WHEN OTHERS THEN
        -- Log error but don't fail the user creation
        RAISE WARNING 'Failed to create profile for user %: %', new.id, SQLERRM;
        RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT ALL ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;

-- 9. Ensure app_config table has proper policies for AI system
ALTER TABLE IF EXISTS public.app_config ENABLE ROW LEVEL SECURITY;

-- Drop existing app_config policies
DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can read non-public configs" ON public.app_config;
DROP POLICY IF EXISTS "System admins can manage configs" ON public.app_config;

-- Create new app_config policies
CREATE POLICY "app_config_public_readable" ON public.app_config
    FOR SELECT USING (is_public = true);

CREATE POLICY "app_config_authenticated_readable" ON public.app_config
    FOR SELECT USING (
        -- Service role can access everything
        (auth.jwt() ->> 'role') = 'service_role' OR
        -- Authenticated users can read all configs
        auth.uid() IS NOT NULL
    );

CREATE POLICY "app_config_admin_manageable" ON public.app_config
    FOR ALL USING (
        -- Service role can manage everything
        (auth.jwt() ->> 'role') = 'service_role'
    );

-- 10. Check if there are any users and create a test user if needed in development
DO $$
DECLARE
    user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM auth.users;
    
    IF user_count = 0 THEN
        RAISE NOTICE 'No users found. You may need to create a user through Supabase Auth.';
        RAISE NOTICE 'Go to: https://supabase.com/dashboard/project/[your-project]/auth/users';
    ELSE
        RAISE NOTICE 'Found % users in the system', user_count;
    END IF;
END $$;

-- 11. Final verification queries
SELECT 
    'Profiles table' as check_type,
    COUNT(*) as count 
FROM public.profiles
UNION ALL
SELECT 
    'App config entries' as check_type,
    COUNT(*) as count
FROM public.app_config
UNION ALL  
SELECT 
    'Auth users' as check_type,
    COUNT(*) as count
FROM auth.users;

-- Show current policies
SELECT 
    'Current RLS policies on profiles:' as info,
    string_agg(polname, ', ') as policies
FROM pg_policy pol
JOIN pg_class pc ON pol.polrelid = pc.oid  
JOIN pg_namespace pn ON pc.relnamespace = pn.oid
WHERE pn.nspname = 'public' AND pc.relname = 'profiles';

COMMIT;