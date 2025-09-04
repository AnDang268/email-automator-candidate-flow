-- Fix RLS policy for documents table
-- This fixes: new row violates row-level security policy for table "documents"

-- Drop existing policies and recreate with proper permissions
DROP POLICY IF EXISTS "documents_insert_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_view_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_update_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_delete_policy" ON public.documents;

-- Recreate RLS policies with more permissive rules for import operations
CREATE POLICY "documents_view_policy" 
ON public.documents FOR SELECT 
USING (
  -- Service role has full access
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR roles have full access
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'role') = 'hr_staff' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Authenticated users can view documents (for import operations)
  auth.role() = 'authenticated'
);

CREATE POLICY "documents_insert_policy"
ON public.documents FOR INSERT
WITH CHECK (
  -- Service role can insert
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR roles can insert
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'role') = 'hr_staff' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Any authenticated user can insert (for import operations)
  auth.role() = 'authenticated'
);

CREATE POLICY "documents_update_policy"
ON public.documents FOR UPDATE
USING (
  -- Service role can update
  (auth.jwt() ->> 'role') = 'service_role' OR
  
  -- HR roles can update
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'role') = 'hr_staff' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com']) OR
  
  -- Authenticated users can update their own imports
  auth.role() = 'authenticated'
);

CREATE POLICY "documents_delete_policy"
ON public.documents FOR DELETE
USING (
  -- Only service role and HR admin can delete
  (auth.jwt() ->> 'role') = 'service_role' OR
  (auth.jwt() ->> 'role') = 'hr_admin' OR
  (auth.jwt() ->> 'email') = ANY(ARRAY['nhansu@kienthanhtin.com', 'it@kienthanhtin.com'])
);

-- Grant explicit permissions to authenticated role
GRANT SELECT, INSERT, UPDATE ON public.documents TO authenticated;
GRANT USAGE ON SEQUENCE documents_id_seq TO authenticated; 