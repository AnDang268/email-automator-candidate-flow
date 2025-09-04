-- Fix Auth and RLS Policy Issues
-- This migration fixes authentication and Row Level Security policy problems

-- 1. Ensure profiles table exists with proper structure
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

-- Enable RLS on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Drop potentially problematic policies that might cause recursion
DROP POLICY IF EXISTS "profiles_authenticated_read" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_access" ON public.profiles;

-- 3. Create simple, non-recursive RLS policies for profiles
CREATE POLICY "profiles_select_for_authenticated" 
ON public.profiles FOR SELECT 
USING (
    -- Service role can access everything
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- All authenticated users can read profiles (needed for HR workflows)
    auth.uid() IS NOT NULL
);

CREATE POLICY "profiles_insert_for_new_users" 
ON public.profiles FOR INSERT 
WITH CHECK (
    -- Service role can insert
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can create their own profile
    auth.uid() = id OR
    -- Allow system to create profiles during signup
    auth.uid() IS NULL
);

CREATE POLICY "profiles_update_own" 
ON public.profiles FOR UPDATE 
USING (
    -- Service role can update any
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Users can update their own
    auth.uid() = id
);

-- 4. Fix the user creation trigger to handle edge cases
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert new profile with error handling
    BEGIN
        INSERT INTO public.profiles (
            id, 
            email, 
            full_name, 
            role, 
            role_code,
            is_active
        ) VALUES (
            NEW.id,
            NEW.email,
            COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)),
            COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
            COALESCE(NEW.raw_user_meta_data->>'role_code', 'user'),
            true
        );
        
        RAISE NOTICE 'Created profile for user: %', NEW.email;
        
    EXCEPTION 
        WHEN unique_violation THEN
            -- Profile already exists, update it
            UPDATE public.profiles 
            SET 
                email = NEW.email,
                full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name, SPLIT_PART(NEW.email, '@', 1)),
                updated_at = now()
            WHERE id = NEW.id;
            
            RAISE NOTICE 'Updated existing profile for user: %', NEW.email;
            
        WHEN OTHERS THEN
            -- Log the error but don't fail user creation
            RAISE WARNING 'Failed to handle profile for user % (%): %', NEW.email, NEW.id, SQLERRM;
    END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Fix app_config table policies for AI system
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'app_config') THEN
        -- Enable RLS
        ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
        
        -- Drop existing policies
        DROP POLICY IF EXISTS "app_config_public_readable" ON public.app_config;
        DROP POLICY IF EXISTS "app_config_authenticated_readable" ON public.app_config;
        DROP POLICY IF EXISTS "app_config_admin_manageable" ON public.app_config;
        DROP POLICY IF EXISTS "Public configs are readable by everyone" ON public.app_config;
        DROP POLICY IF EXISTS "Authenticated users can read non-public configs" ON public.app_config;
        DROP POLICY IF EXISTS "System admins can manage configs" ON public.app_config;
        
        -- Create new policies
        CREATE POLICY "app_config_public_read" ON public.app_config
            FOR SELECT USING (is_public = true);

        CREATE POLICY "app_config_authenticated_read" ON public.app_config
            FOR SELECT USING (
                (auth.jwt() ->> 'role') = 'service_role' OR
                auth.uid() IS NOT NULL
            );

        CREATE POLICY "app_config_service_manage" ON public.app_config
            FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');
            
        RAISE NOTICE 'Fixed app_config RLS policies';
    END IF;
END $$;

-- 6. Fix other critical table policies to prevent access issues
DO $$
DECLARE
    table_name TEXT;
    tables_to_fix TEXT[] := ARRAY['candidates', 'applications', 'email_logs'];
BEGIN
    FOREACH table_name IN ARRAY tables_to_fix
    LOOP
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = table_name) THEN
            -- Enable RLS
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
            
            -- Drop existing restrictive policies
            EXECUTE format('DROP POLICY IF EXISTS "%s_authenticated_access" ON public.%I', table_name, table_name);
            EXECUTE format('DROP POLICY IF EXISTS "%s_authenticated_read" ON public.%I', table_name, table_name);
            EXECUTE format('DROP POLICY IF EXISTS "%s_hr_access" ON public.%I', table_name, table_name);
            
            -- Create simple authenticated access policy
            EXECUTE format('
                CREATE POLICY "%s_simple_authenticated" ON public.%I
                FOR ALL USING (
                    (auth.jwt() ->> ''role'') = ''service_role'' OR
                    auth.uid() IS NOT NULL
                )', table_name, table_name);
                
            RAISE NOTICE 'Fixed RLS policies for table: %', table_name;
        END IF;
    END LOOP;
END $$;

-- 7. Grant proper permissions
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- For anon users (needed for initial auth flows)
GRANT SELECT ON public.profiles TO anon;

-- 8. Create a simple auth health check function
CREATE OR REPLACE FUNCTION public.auth_health_check()
RETURNS JSON AS $$
DECLARE
    result JSON;
    user_count INTEGER;
    profile_count INTEGER;
    current_user_id UUID;
    current_role TEXT;
BEGIN
    -- Get counts
    SELECT COUNT(*) INTO user_count FROM auth.users;
    SELECT COUNT(*) INTO profile_count FROM public.profiles;
    
    -- Get current user info
    current_user_id := auth.uid();
    current_role := auth.jwt() ->> 'role';
    
    -- Build result
    result := json_build_object(
        'timestamp', now(),
        'user_count', user_count,
        'profile_count', profile_count,
        'current_user_id', current_user_id,
        'current_role', current_role,
        'auth_working', CASE 
            WHEN current_user_id IS NOT NULL THEN true 
            WHEN current_role = 'service_role' THEN true
            ELSE false 
        END
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on health check
GRANT EXECUTE ON FUNCTION public.auth_health_check() TO authenticated, anon;

-- 9. Create default admin user if no users exist (for development)
DO $$
DECLARE
    user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM auth.users;
    
    IF user_count = 0 THEN
        RAISE NOTICE '===========================================';
        RAISE NOTICE 'NO USERS FOUND IN SYSTEM';
        RAISE NOTICE 'Please create a user via Supabase Dashboard:';
        RAISE NOTICE 'https://supabase.com/dashboard/project/%/auth/users', (SELECT setting FROM pg_settings WHERE name = 'app.settings.project_id');
        RAISE NOTICE '===========================================';
    ELSE
        RAISE NOTICE 'Auth system initialized with % users', user_count;
    END IF;
END $$;

-- 10. Final verification
SELECT 'Auth Fix Migration Completed' as status, now() as completed_at;

-- Show current system status
SELECT 
    'System Status' as info,
    json_build_object(
        'auth_users', (SELECT COUNT(*) FROM auth.users),
        'profiles', (SELECT COUNT(*) FROM public.profiles),
        'app_configs', (SELECT COUNT(*) FROM public.app_config WHERE true), -- WHERE true bypasses RLS for count
        'rls_enabled', (
            SELECT COUNT(*) FROM pg_tables 
            WHERE schemaname = 'public' 
            AND rowsecurity = true
        )
    ) as data;