-- Fix candidate_profiles RLS policy to allow authenticated users to create their own profiles
DROP POLICY IF EXISTS "candidate_profiles_insert_policy" ON public.candidate_profiles;

CREATE POLICY "candidate_profiles_insert_policy" 
ON public.candidate_profiles 
FOR INSERT 
WITH CHECK (
  -- Service role can always insert
  ((auth.jwt() ->> 'role'::text) = 'service_role'::text) OR 
  -- HR admin can always insert
  ((auth.jwt() ->> 'role'::text) = 'hr_admin'::text) OR 
  -- Specific admin emails can always insert
  ((auth.jwt() ->> 'email'::text) = ANY (ARRAY['nhansu@kienthanhtin.com'::text, 'it@kienthanhtin.com'::text])) OR 
  -- Any authenticated user can create a profile if they have a matching candidate record
  (
    auth.role() = 'authenticated' AND 
    candidate_id IN (
      SELECT candidates.id 
      FROM candidates 
      WHERE (candidates.email)::text = (auth.jwt() ->> 'email'::text)
    )
  ) OR
  -- Allow authenticated users to create profiles during signup process
  (auth.role() = 'authenticated' AND auth.uid() IS NOT NULL)
);