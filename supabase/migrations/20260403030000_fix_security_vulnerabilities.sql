-- Migration: Fix Supabase Security Vulnerabilities
-- Date: 2026-04-03
-- Purpose: Address mutable search_path warnings and overly permissive RLS policies

BEGIN;

-- =====================================================
-- SECTION 1: Fix mutable search_path (Security 0011)
-- =====================================================

-- Automatically identify and fix search_path for ALL functions in public schema
-- This handles overloads and complex signatures dynamically
DO $$
DECLARE
    func_record RECORD;
BEGIN
    FOR func_record IN (
        SELECT 
            n.nspname as schema_name,
            p.proname as function_name,
            pg_get_function_identity_arguments(p.oid) as signature
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
          AND p.prokind IN ('f', 'p') -- functions and procedures
          AND p.proname NOT IN ('update_updated_at_column') -- Skip system-like basics if needed, but usually safe
    ) LOOP
        BEGIN
            -- Only apply if it doesn't already have a search_path set (optional, but safer to just apply)
            EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public', 
                           func_record.schema_name, func_record.function_name, func_record.signature);
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Skipping % (%s): %', func_record.function_name, func_record.signature, SQLERRM;
        END;
    END LOOP;
END $$;

-- =====================================================
-- SECTION 2: Tighten RLS Policies (Security 0024)
-- =====================================================

-- Table: ai_providers
DROP POLICY IF EXISTS "Allow authenticated users to create AI providers" ON ai_providers;
CREATE POLICY "Allow authenticated users to create AI providers"
  ON ai_providers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  );

DROP POLICY IF EXISTS "Allow authenticated users to update AI providers" ON ai_providers;
CREATE POLICY "Allow authenticated users to update AI providers"
  ON ai_providers
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  );

-- Table: app_config
DROP POLICY IF EXISTS "app_config_all_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_select_authenticated" ON app_config;
DROP POLICY IF EXISTS "app_config_manage_admin" ON app_config;

CREATE POLICY "app_config_select_authenticated" ON app_config
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "app_config_manage_admin" ON app_config
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  );

-- Table: applications
DROP POLICY IF EXISTS "applications_delete_authenticated" ON applications;
DROP POLICY IF EXISTS "applications_insert_authenticated" ON applications;
DROP POLICY IF EXISTS "applications_update_authenticated" ON applications;
DROP POLICY IF EXISTS "applications_manage_hr" ON applications;

CREATE POLICY "applications_manage_hr" ON applications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff') OR profiles.role_code IN ('super_admin', 'hr_admin', 'hr_staff'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin', 'hr_staff') OR profiles.role_code IN ('super_admin', 'hr_admin', 'hr_staff'))
    )
  );

-- Table: assets
DROP POLICY IF EXISTS "Allow authenticated delete" ON assets;
DROP POLICY IF EXISTS "Allow authenticated insert" ON assets;
DROP POLICY IF EXISTS "Allow authenticated management assets" ON assets;
DROP POLICY IF EXISTS "Allow authenticated update" ON assets;
DROP POLICY IF EXISTS "assets_manage_admin" ON assets;

CREATE POLICY "assets_manage_admin" ON assets
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role IN ('admin', 'super_admin', 'hr_admin') OR profiles.role_code IN ('super_admin', 'hr_admin'))
    )
  );

COMMIT;
