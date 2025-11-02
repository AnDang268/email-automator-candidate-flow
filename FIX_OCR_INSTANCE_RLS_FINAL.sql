-- FIX: Re-enable RLS with correct permissive policies for OCR instances
-- Run in Supabase SQL Editor

-- Re-enable RLS
ALTER TABLE ocr_instance_configs ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies
DROP POLICY IF EXISTS "Authenticated users can read OCR instance configs" ON ocr_instance_configs;
DROP POLICY IF EXISTS "Users can manage their OCR instance configs" ON ocr_instance_configs;
DROP POLICY IF EXISTS "Authenticated users can manage OCR instance configs" ON ocr_instance_configs;

-- Create single permissive policy for ALL operations
CREATE POLICY "Allow all operations for authenticated users"
  ON ocr_instance_configs
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Verify policy
SELECT policyname, cmd, roles
FROM pg_policies 
WHERE tablename = 'ocr_instance_configs';

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'ocr_instance_configs';
