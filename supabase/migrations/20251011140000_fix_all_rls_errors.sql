-- =============================================================================
-- MIGRATION: FIX ALL RLS ERRORS (406, 400)
-- DATE: 2025-10-11
-- REASON: Multiple tables have missing or broken RLS policies causing
-- 406 Not Acceptable and 400 Bad Request errors in System Admin page
-- =============================================================================

-- =============================================================================
-- FIX 1: APP_CONFIG TABLE
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "app_config_authenticated_read" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_write" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_insert" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_update" ON public.app_config;
DROP POLICY IF EXISTS "app_config_authenticated_delete" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can read app_config" ON public.app_config;
DROP POLICY IF EXISTS "Authenticated users can manage app_config" ON public.app_config;

-- Enable RLS
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Create permissive policies
CREATE POLICY "Allow all for authenticated users on app_config"
ON public.app_config
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- FIX 2: CANDIDATES TABLE
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "HR can manage candidates" ON public.candidates;
DROP POLICY IF EXISTS "Regular users can view candidates" ON public.candidates;
DROP POLICY IF EXISTS "Users can view candidates if they have permission" ON public.candidates;
DROP POLICY IF EXISTS "Users can manage candidates if they have permission" ON public.candidates;

-- Enable RLS
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for authenticated users
CREATE POLICY "Allow all for authenticated users on candidates"
ON public.candidates
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- FIX 3: APPLICATIONS TABLE (if needed)
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "HR can manage applications" ON public.applications;
DROP POLICY IF EXISTS "Regular users can view applications" ON public.applications;
DROP POLICY IF EXISTS "Users can view applications if they have permission" ON public.applications;
DROP POLICY IF EXISTS "Users can manage applications if they have permission" ON public.applications;

-- Enable RLS
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Create permissive policies
CREATE POLICY "Allow all for authenticated users on applications"
ON public.applications
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- FIX 4: BASIC_ASSETS TABLE
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "basic_assets_authenticated_read" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_insert" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_update" ON public.basic_assets;
DROP POLICY IF EXISTS "basic_assets_authenticated_delete" ON public.basic_assets;
DROP POLICY IF EXISTS "Admins can manage all assets" ON public.basic_assets;
DROP POLICY IF EXISTS "Users can view all assets with permission" ON public.basic_assets;

-- Enable RLS
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;

-- Create permissive policies
CREATE POLICY "Allow all for authenticated users on basic_assets"
ON public.basic_assets
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- FIX 5: USER_RESOURCES TABLE
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "user_resources_authenticated_read" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_insert" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_update" ON public.user_resources;
DROP POLICY IF EXISTS "user_resources_authenticated_delete" ON public.user_resources;
DROP POLICY IF EXISTS "Admins can manage all user resources" ON public.user_resources;
DROP POLICY IF EXISTS "Users can view all user resources with permission" ON public.user_resources;
DROP POLICY IF EXISTS "Users can view their own assigned resources" ON public.user_resources;

-- Enable RLS
ALTER TABLE public.user_resources ENABLE ROW LEVEL SECURITY;

-- Create permissive policies
CREATE POLICY "Allow all for authenticated users on user_resources"
ON public.user_resources
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- FIX 6: CONTRACTS TABLE
-- =============================================================================

-- Drop all existing policies
DROP POLICY IF EXISTS "contracts_authenticated_read" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_insert" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_update" ON public.contracts;
DROP POLICY IF EXISTS "contracts_authenticated_delete" ON public.contracts;
DROP POLICY IF EXISTS "Admins can manage all contracts" ON public.contracts;
DROP POLICY IF EXISTS "Users can view all contracts with permission" ON public.contracts;

-- Enable RLS
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

-- Create permissive policies
CREATE POLICY "Allow all for authenticated users on contracts"
ON public.contracts
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- VERIFICATION QUERIES (commented out - run manually to verify)
-- =============================================================================

-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies
-- WHERE tablename IN ('app_config', 'candidates', 'applications', 'basic_assets', 'user_resources', 'contracts')
-- ORDER BY tablename, policyname;

-- =============================================================================
-- MIGRATION COMPLETE
-- All tables now have permissive RLS policies for authenticated users
-- =============================================================================
