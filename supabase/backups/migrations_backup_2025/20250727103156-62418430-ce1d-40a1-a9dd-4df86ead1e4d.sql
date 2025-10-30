-- Fix RLS policies for candidate_profiles - consolidate into single permissive policy
-- Drop all existing INSERT policies first
DROP POLICY IF EXISTS "Allow authenticated users to insert profiles" ON public.candidate_profiles;
DROP POLICY IF EXISTS "Debug: Allow all inserts for authenticated users" ON public.candidate_profiles;
DROP POLICY IF EXISTS "Debug: Allow all operations for authenticated users" ON public.candidate_profiles;
DROP POLICY IF EXISTS "candidate_profiles_insert_policy" ON public.candidate_profiles;

-- Create a single, comprehensive and permissive INSERT policy
CREATE POLICY "candidate_profiles_insert_comprehensive" 
ON public.candidate_profiles 
FOR INSERT 
TO authenticated
AS PERMISSIVE
WITH CHECK (
  -- Service role can always insert
  ((auth.jwt() ->> 'role'::text) = 'service_role'::text) OR 
  -- HR admin can always insert
  ((auth.jwt() ->> 'role'::text) = 'hr_admin'::text) OR 
  -- Specific admin emails can always insert
  ((auth.jwt() ->> 'email'::text) = ANY (ARRAY['nhansu@kienthanhtin.com'::text, 'it@kienthanhtin.com'::text])) OR 
  -- Any authenticated user can create profiles
  (auth.role() = 'authenticated' AND auth.uid() IS NOT NULL)
);