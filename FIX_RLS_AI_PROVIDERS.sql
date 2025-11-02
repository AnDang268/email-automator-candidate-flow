-- FIX RLS POLICIES FOR AI_PROVIDERS TABLE
-- Run this in Supabase SQL Editor

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to view AI providers" ON ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to create AI providers" ON ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to update AI providers" ON ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to delete inactive AI providers" ON ai_providers;

-- Create new permissive policies

-- Allow ALL authenticated users to SELECT (read)
CREATE POLICY "Enable read access for authenticated users"
  ON ai_providers
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow ALL authenticated users to INSERT
CREATE POLICY "Enable insert access for authenticated users"
  ON ai_providers
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow ALL authenticated users to UPDATE
CREATE POLICY "Enable update access for authenticated users"
  ON ai_providers
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow DELETE only for inactive providers
CREATE POLICY "Enable delete access for inactive providers"
  ON ai_providers
  FOR DELETE
  TO authenticated
  USING (is_active = false);

-- Alternative: If still getting 406, temporarily disable RLS for testing
-- ALTER TABLE ai_providers DISABLE ROW LEVEL SECURITY;
-- WARNING: Only for testing! Re-enable after fixing:
-- ALTER TABLE ai_providers ENABLE ROW LEVEL SECURITY;
