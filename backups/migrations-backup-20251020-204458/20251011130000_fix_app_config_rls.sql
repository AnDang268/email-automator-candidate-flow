-- =============================================================================
-- MIGRATION: FIX APP_CONFIG RLS POLICIES
-- DATE: 2025-10-11
-- REASON: app_config table is missing RLS policies, causing 406 errors
-- in System Admin page. This migration adds simple, permissive policies
-- for authenticated users to read/write app_config.
-- =============================================================================

-- Drop any existing policies on app_config
DROP POLICY IF EXISTS "app_config_authenticated_read" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_write" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_insert" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_update" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_delete" ON public.app_config;

-- Enable RLS on app_config if not already enabled
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Create simple permissive policies for authenticated users
-- Allow all authenticated users to read public configs
CREATE POLICY "Authenticated users can read app_config"
ON public.app_config
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert/update/delete app_config
-- (In production, you may want to restrict this to admin roles only)
CREATE POLICY "Authenticated users can manage app_config"
ON public.app_config
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- MIGRATION COMPLETE
-- =============================================================================
