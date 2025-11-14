-- Migration: Fix RLS policies for interview_routing_rules table
-- Created: 2025-11-14
-- Issue: RLS policies were checking auth.jwt() incorrectly
-- Fix: Check user role from profiles table instead

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to read routing rules" ON interview_routing_rules;
DROP POLICY IF EXISTS "Allow HR admins to modify routing rules" ON interview_routing_rules;

-- Policy 1: Allow all authenticated users to read routing rules
CREATE POLICY "Allow authenticated users to read routing rules"
  ON interview_routing_rules
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy 2: Allow insert for authenticated users with proper roles
CREATE POLICY "Allow authorized users to insert routing rules"
  ON interview_routing_rules
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role_code IN ('super_admin', 'admin', 'hr_admin', 'hr_staff')
        AND profiles.is_active = true
    )
  );

-- Policy 3: Allow update for authenticated users with proper roles
CREATE POLICY "Allow authorized users to update routing rules"
  ON interview_routing_rules
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role_code IN ('super_admin', 'admin', 'hr_admin', 'hr_staff')
        AND profiles.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role_code IN ('super_admin', 'admin', 'hr_admin', 'hr_staff')
        AND profiles.is_active = true
    )
  );

-- Policy 4: Allow delete for authenticated users with proper roles
CREATE POLICY "Allow authorized users to delete routing rules"
  ON interview_routing_rules
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role_code IN ('super_admin', 'admin', 'hr_admin', 'hr_staff')
        AND profiles.is_active = true
    )
  );

-- Grant proper permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON interview_routing_rules TO authenticated;
GRANT ALL ON interview_routing_rules TO service_role;

-- Log migration
DO $$
BEGIN
  RAISE NOTICE '✅ Fixed RLS policies for interview_routing_rules table';
END $$;
