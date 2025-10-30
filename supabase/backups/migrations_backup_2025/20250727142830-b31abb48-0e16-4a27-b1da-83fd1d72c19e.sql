-- Remove the problematic "Deny all access by default" policy
DROP POLICY IF EXISTS "Deny all access by default" ON candidate_profiles;

-- Remove the old "Insert if user is candidate" policy  
DROP POLICY IF EXISTS "Insert if user is candidate" ON candidate_profiles;

-- Simplify and fix the RLS policies for candidate_profiles
-- Allow HR staff and admins full access
CREATE POLICY "hr_admin_full_access_candidate_profiles" 
ON candidate_profiles FOR ALL 
TO authenticated 
USING (
  ((auth.jwt() ->> 'role'::text) = 'service_role'::text) OR 
  ((auth.jwt() ->> 'role'::text) = 'hr_admin'::text) OR 
  ((auth.jwt() ->> 'email'::text) = ANY (ARRAY['nhansu@kienthanhtin.com'::text, 'it@kienthanhtin.com'::text])) OR
  ((auth.jwt() ->> 'role'::text) = 'hr_staff'::text)
)
WITH CHECK (
  ((auth.jwt() ->> 'role'::text) = 'service_role'::text) OR 
  ((auth.jwt() ->> 'role'::text) = 'hr_admin'::text) OR 
  ((auth.jwt() ->> 'email'::text) = ANY (ARRAY['nhansu@kienthanhtin.com'::text, 'it@kienthanhtin.com'::text])) OR
  ((auth.jwt() ->> 'role'::text) = 'hr_staff'::text)
);

-- Allow candidates to access their own profiles
CREATE POLICY "candidates_own_profile_access" 
ON candidate_profiles FOR ALL 
TO authenticated 
USING (
  candidate_id IN (
    SELECT candidates.id 
    FROM candidates 
    WHERE (candidates.email)::text = (auth.jwt() ->> 'email'::text)
  )
)
WITH CHECK (
  candidate_id IN (
    SELECT candidates.id 
    FROM candidates 
    WHERE (candidates.email)::text = (auth.jwt() ->> 'email'::text)
  )
);

-- Allow authenticated users to create profiles (for signup process)
CREATE POLICY "authenticated_can_insert_profile" 
ON candidate_profiles FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);