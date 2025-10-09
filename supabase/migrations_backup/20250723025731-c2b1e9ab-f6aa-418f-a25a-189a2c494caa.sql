-- Fix infinite recursion in candidates table RLS policies
-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "candidates_select_consolidated" ON candidates;
DROP POLICY IF EXISTS "hr_staff_candidates" ON candidates;

-- Create new simplified policies
CREATE POLICY "candidates_view_policy" 
ON candidates FOR SELECT 
USING (
  -- Service role has full access
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin has full access
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can see their own profile
  email = (auth.jwt() ->> 'email') OR
  
  -- HR staff can see candidates they handle (simplified check)
  (auth.jwt() ->> 'role') = 'hr_staff'
);

CREATE POLICY "candidates_insert_policy"
ON candidates FOR INSERT
WITH CHECK (
  -- Service role can insert
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can insert
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Anyone can create their own candidate record
  email = (auth.jwt() ->> 'email')
);

CREATE POLICY "candidates_update_policy"
ON candidates FOR UPDATE
USING (
  -- Service role can update
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR admin can update
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Candidates can update their own profile
  email = (auth.jwt() ->> 'email')
);

CREATE POLICY "candidates_delete_policy"
ON candidates FOR DELETE
USING (
  -- Only service role and HR admin can delete
  (auth.jwt() ->> 'role') = 'service_role' OR
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);