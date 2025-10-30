-- Fix RLS policies for app_config to allow AI provider initialization
-- Issue: Cannot insert ai_providers_list due to RLS blocking inserts

-- First, check if table exists and has RLS enabled
DO $$
BEGIN
  -- Enable RLS if not already enabled
  ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

  RAISE NOTICE 'RLS enabled for app_config';
END $$;

-- Drop existing policies that might be blocking
DROP POLICY IF EXISTS "Allow authenticated users to read app_config" ON app_config;
DROP POLICY IF EXISTS "Allow service role to manage app_config" ON app_config;
DROP POLICY IF EXISTS "Allow authenticated to insert app_config" ON app_config;
DROP POLICY IF EXISTS "Allow authenticated to update app_config" ON app_config;

-- Create comprehensive policies for app_config
-- 1. Allow authenticated users to read all configs
CREATE POLICY "Allow authenticated users to read app_config"
  ON app_config
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. Allow authenticated users to insert configs
CREATE POLICY "Allow authenticated users to insert app_config"
  ON app_config
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 3. Allow authenticated users to update configs
CREATE POLICY "Allow authenticated users to update app_config"
  ON app_config
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. Allow authenticated users to delete configs
CREATE POLICY "Allow authenticated users to delete app_config"
  ON app_config
  FOR DELETE
  TO authenticated
  USING (true);

-- 5. Allow service role full access (bypass RLS)
CREATE POLICY "Allow service role full access to app_config"
  ON app_config
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 6. Allow anon users to read public configs (optional, for public API)
CREATE POLICY "Allow anon users to read public app_config"
  ON app_config
  FOR SELECT
  TO anon
  USING (category IN ('public', 'system'));

-- Verify policies were created
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename = 'app_config';

  RAISE NOTICE 'Created % RLS policies for app_config', policy_count;
END $$;
