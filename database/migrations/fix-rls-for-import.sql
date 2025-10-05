-- Fix RLS Policies to Allow Import
-- This allows authenticated users to insert data into tables

-- ============================================
-- 1. BASIC_ASSETS TABLE
-- ============================================

-- Drop old restrictive policies
DROP POLICY IF EXISTS "Users can create basic assets" ON basic_assets;

-- Create new permissive policy for INSERT
CREATE POLICY "basic_assets_authenticated_insert"
ON basic_assets FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Ensure authenticated users can read
CREATE POLICY "basic_assets_authenticated_read"
ON basic_assets FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Allow updates
CREATE POLICY "basic_assets_authenticated_update"
ON basic_assets FOR UPDATE
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- 2. USER_RESOURCES TABLE
-- ============================================

-- Drop old policies if exist
DROP POLICY IF EXISTS "Users can create user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can view user resources" ON user_resources;
DROP POLICY IF EXISTS "Users can update user resources" ON user_resources;

-- Create new permissive policies
CREATE POLICY "user_resources_authenticated_all"
ON user_resources FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- 3. CONTRACTS TABLE
-- ============================================

-- Drop old policies if exist
DROP POLICY IF EXISTS "Users can create contracts" ON contracts;
DROP POLICY IF EXISTS "Users can view contracts" ON contracts;
DROP POLICY IF EXISTS "Users can update contracts" ON contracts;

-- Create new permissive policies
CREATE POLICY "contracts_authenticated_all"
ON contracts FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- 4. CANDIDATES & APPLICATIONS (already should be OK)
-- ============================================

-- Ensure candidates table policies are permissive
DROP POLICY IF EXISTS "Users can create candidates" ON candidates;
DROP POLICY IF EXISTS "Users can view candidates" ON candidates;
DROP POLICY IF EXISTS "Users can update candidates" ON candidates;
DROP POLICY IF EXISTS "Users can delete candidates" ON candidates;

CREATE POLICY "candidates_authenticated_all"
ON candidates FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Ensure applications table policies are permissive
DROP POLICY IF EXISTS "Users can create applications" ON applications;
DROP POLICY IF EXISTS "Users can view applications" ON applications;
DROP POLICY IF EXISTS "Users can update applications" ON applications;

CREATE POLICY "applications_authenticated_all"
ON applications FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- VERIFY
-- ============================================

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('basic_assets', 'user_resources', 'contracts', 'candidates', 'applications')
ORDER BY tablename, policyname;
