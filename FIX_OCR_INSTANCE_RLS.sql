-- FIX OCR INSTANCE CONFIGS RLS POLICIES
-- Run this in Supabase SQL Editor

-- Drop old restrictive policy
DROP POLICY IF EXISTS "Users can manage their OCR instance configs" ON ocr_instance_configs;

-- Create new permissive policy - allow ALL authenticated users
CREATE POLICY "Authenticated users can manage OCR instance configs"
  ON ocr_instance_configs FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Verify policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE tablename = 'ocr_instance_configs'
ORDER BY policyname;
