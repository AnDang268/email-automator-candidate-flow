-- Fix profiles table RLS policies to allow authentication and basic operations
-- This migration adds essential RLS policies for the profiles table

-- Create RLS policies for profiles table to enable authentication
DO $$
BEGIN
    -- Drop existing policies if they exist to avoid conflicts
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Public profiles are viewable" ON public.profiles;
    DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Service role has full access" ON public.profiles;

    -- Create essential policies for profiles table

    -- Allow users to read their own profile
    CREATE POLICY "Users can view their own profile" ON public.profiles
        FOR SELECT USING (auth.uid() = id);

    -- Allow users to update their own profile
    CREATE POLICY "Users can update their own profile" ON public.profiles
        FOR UPDATE USING (auth.uid() = id);

    -- Allow users to insert their own profile (needed for signup)
    CREATE POLICY "Users can insert their own profile" ON public.profiles
        FOR INSERT WITH CHECK (auth.uid() = id);

    -- Allow authenticated users to view all profiles (needed for UI functionality)
    CREATE POLICY "Authenticated users can view profiles" ON public.profiles
        FOR SELECT TO authenticated USING (true);

    -- Allow service role full access (needed for system operations)
    CREATE POLICY "Service role has full access" ON public.profiles
        FOR ALL TO service_role USING (true);

    RAISE NOTICE 'Created RLS policies for profiles table';

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error creating profiles RLS policies: %', SQLERRM;
END $$;

-- Also ensure other essential auth-related functions work
-- Recreate the user creation function if needed
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        'user'
    );
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error but don't fail the trigger
        RAISE WARNING 'Error creating profile for new user: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Grant necessary permissions
GRANT SELECT ON public.profiles TO authenticated, anon;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;

-- Add comment
COMMENT ON TABLE public.profiles IS 'User profiles with RLS enabled for secure access';