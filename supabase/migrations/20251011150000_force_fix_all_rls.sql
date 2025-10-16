-- =============================================================================
-- FORCE FIX ALL RLS POLICIES - DROP EVERYTHING AND RECREATE
-- DATE: 2025-10-11
-- This script will forcefully drop ALL existing policies and create new ones
-- =============================================================================

-- =============================================================================
-- STEP 1: DROP ALL EXISTING POLICIES ON APP_CONFIG
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'app_config' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.app_config';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 2: DROP ALL EXISTING POLICIES ON CANDIDATES
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'candidates' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.candidates';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 3: DROP ALL EXISTING POLICIES ON APPLICATIONS
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'applications' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.applications';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 4: DROP ALL EXISTING POLICIES ON BASIC_ASSETS
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'basic_assets' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.basic_assets';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 5: DROP ALL EXISTING POLICIES ON USER_RESOURCES
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_resources' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.user_resources';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 6: DROP ALL EXISTING POLICIES ON CONTRACTS
-- =============================================================================
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'contracts' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.contracts';
    END LOOP;
END $$;

-- =============================================================================
-- STEP 7: ENABLE RLS ON ALL TABLES
-- =============================================================================
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.basic_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- STEP 8: CREATE NEW SIMPLE POLICIES FOR ALL TABLES
-- =============================================================================

-- APP_CONFIG: Allow all authenticated users
CREATE POLICY "authenticated_all_app_config"
ON public.app_config
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- CANDIDATES: Allow all authenticated users
CREATE POLICY "authenticated_all_candidates"
ON public.candidates
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- APPLICATIONS: Allow all authenticated users
CREATE POLICY "authenticated_all_applications"
ON public.applications
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- BASIC_ASSETS: Allow all authenticated users
CREATE POLICY "authenticated_all_basic_assets"
ON public.basic_assets
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- USER_RESOURCES: Allow all authenticated users
CREATE POLICY "authenticated_all_user_resources"
ON public.user_resources
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- CONTRACTS: Allow all authenticated users
CREATE POLICY "authenticated_all_contracts"
ON public.contracts
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- =============================================================================
-- VERIFICATION: List all policies
-- =============================================================================
-- Run this separately to verify:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd
-- FROM pg_policies
-- WHERE tablename IN ('app_config', 'candidates', 'applications', 'basic_assets', 'user_resources', 'contracts')
-- ORDER BY tablename, policyname;

-- =============================================================================
-- MIGRATION COMPLETE
-- All tables now have clean, simple RLS policies for authenticated users
-- =============================================================================
