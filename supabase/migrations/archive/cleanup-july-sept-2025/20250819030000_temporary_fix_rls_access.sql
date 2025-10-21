-- =============================================================================
-- TEMPORARY FIX FOR RLS ACCESS ISSUES
-- =============================================================================
-- This migration temporarily relaxes RLS policies to allow admin access
-- while maintaining security for sensitive data
-- =============================================================================

-- =============================================================================
-- 1. FIX CANDIDATES TABLE ACCESS FOR ADMINS
-- =============================================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "candidates_hr_access" ON public.candidates;

-- Create more permissive policy for authenticated users with admin roles
CREATE POLICY "candidates_admin_access" 
ON public.candidates FOR SELECT 
USING (
    -- Allow admin roles to access candidate data
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        AND p.is_active = true
    )
    OR
    -- Allow candidates to view their own data
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.email = candidates.email
        AND p.is_active = true
    )
    OR
    -- Temporary: Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 2. FIX APPLICATIONS TABLE ACCESS FOR ADMINS
-- =============================================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "applications_hr_access" ON public.applications;

-- Create more permissive policy
CREATE POLICY "applications_admin_access" 
ON public.applications FOR SELECT 
USING (
    -- Allow admin roles to access application data
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        AND p.is_active = true
    )
    OR
    -- Allow candidates to view their own applications
    EXISTS (
        SELECT 1 FROM public.candidates c
        INNER JOIN public.profiles p ON p.email = c.email
        WHERE c.id = applications.candidate_id 
        AND p.id = auth.uid()
        AND p.is_active = true
    )
    OR
    -- Temporary: Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 3. FIX PROFILES TABLE ACCESS
-- =============================================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "profiles_own_access" ON public.profiles;

-- Create more permissive policy
CREATE POLICY "profiles_admin_access" 
ON public.profiles FOR SELECT 
USING (
    -- Users can view their own profile
    id = auth.uid()
    OR
    -- Admin roles can view all profiles
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        AND p.is_active = true
    )
    OR
    -- Temporary: Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 4. ENSURE ROLES TABLE IS ACCESSIBLE
-- =============================================================================

-- Make sure roles table allows read access for authenticated users
DROP POLICY IF EXISTS "roles_authenticated_access" ON public.roles;

CREATE POLICY "roles_read_access" 
ON public.roles FOR SELECT 
USING (
    -- Allow all authenticated users to read roles (needed for UI)
    auth.uid() IS NOT NULL
    OR
    -- Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 5. FIX EMAIL LOGS ACCESS
-- =============================================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "email_logs_hr_only" ON public.email_logs;

-- Create policy that allows admin access
CREATE POLICY "email_logs_admin_access" 
ON public.email_logs FOR SELECT 
USING (
    -- Only HR staff and admins can view email logs
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        AND p.is_active = true
    )
    OR
    -- Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 6. FIX DOCUMENTS ACCESS
-- =============================================================================

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "documents_hr_access" ON public.documents;

-- Create policy that allows admin access
CREATE POLICY "documents_admin_access" 
ON public.documents FOR SELECT 
USING (
    -- HR staff and admins can view documents
    EXISTS (
        SELECT 1 FROM public.profiles p 
        WHERE p.id = auth.uid() 
        AND p.role IN ('admin', 'hr_admin', 'hr_staff', 'super_admin')
        AND p.is_active = true
    )
    OR
    -- Candidates can view their own documents
    EXISTS (
        SELECT 1 FROM public.candidates c
        INNER JOIN public.profiles p ON p.email = c.email
        WHERE c.id = documents.candidate_id 
        AND p.id = auth.uid()
        AND p.is_active = true
    )
    OR
    -- Document uploader can view (if uploaded_by exists)
    (uploaded_by IS NOT NULL AND uploaded_by = auth.uid())
    OR
    -- Allow service role access
    (auth.jwt() ->> 'role') = 'service_role'
);

-- =============================================================================
-- 7. LOG THE TEMPORARY FIX
-- =============================================================================

DO $$
BEGIN
    RAISE NOTICE '=== TEMPORARY RLS FIX APPLIED ===';
    RAISE NOTICE '✅ Candidates table access relaxed for admins';
    RAISE NOTICE '✅ Applications table access relaxed for admins';
    RAISE NOTICE '✅ Profiles table access fixed';
    RAISE NOTICE '✅ Roles table made readable';
    RAISE NOTICE '✅ Email logs and documents access fixed';
    RAISE NOTICE '⚠️  Service role access temporarily allowed for debugging';
    RAISE NOTICE '=== Frontend should work now ===';
END $$;