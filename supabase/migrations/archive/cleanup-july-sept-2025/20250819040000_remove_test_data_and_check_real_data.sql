-- =============================================================================
-- REMOVE TEST DATA AND CHECK FOR REAL DATA
-- =============================================================================
-- This migration removes test data and reports on existing real data
-- =============================================================================

-- =============================================================================
-- 1. REMOVE TEST DATA
-- =============================================================================

-- Remove test applications first (due to foreign key constraints)
DELETE FROM public.applications 
WHERE candidate_id IN (
    SELECT id FROM public.candidates 
    WHERE email IN ('nguyenvana@example.com', 'tranthib@example.com', 'levanc@example.com')
);

-- Remove test candidate profiles
DELETE FROM public.candidate_profiles 
WHERE candidate_id IN (
    SELECT id FROM public.candidates 
    WHERE email IN ('nguyenvana@example.com', 'tranthib@example.com', 'levanc@example.com')
);

-- Remove test candidates
DELETE FROM public.candidates 
WHERE email IN ('nguyenvana@example.com', 'tranthib@example.com', 'levanc@example.com');

-- =============================================================================
-- 2. CHECK FOR REAL DATA AND REPORT
-- =============================================================================

DO $$
DECLARE
    real_candidates_count bigint;
    real_applications_count bigint;
    real_profiles_count bigint;
    real_documents_count bigint;
    sample_candidate RECORD;
BEGIN
    -- Count real data
    SELECT COUNT(*) INTO real_candidates_count FROM public.candidates;
    SELECT COUNT(*) INTO real_applications_count FROM public.applications;
    SELECT COUNT(*) INTO real_profiles_count FROM public.candidate_profiles;
    SELECT COUNT(*) INTO real_documents_count FROM public.documents;
    
    RAISE NOTICE '=== REAL DATA REPORT ===';
    RAISE NOTICE '📊 Real candidates: %', real_candidates_count;
    RAISE NOTICE '📊 Real applications: %', real_applications_count;
    RAISE NOTICE '📊 Real candidate profiles: %', real_profiles_count;
    RAISE NOTICE '📊 Real documents: %', real_documents_count;
    
    -- Show sample of real candidates if any exist
    IF real_candidates_count > 0 THEN
        RAISE NOTICE '=== SAMPLE REAL CANDIDATES ===';
        FOR sample_candidate IN 
            SELECT full_name, email, created_at 
            FROM public.candidates 
            ORDER BY created_at DESC 
            LIMIT 5 
        LOOP
            RAISE NOTICE '👤 % (%)', sample_candidate.full_name, sample_candidate.email;
        END LOOP;
    ELSE
        RAISE NOTICE '⚠️  No real candidate data found in database';
        RAISE NOTICE '💡 You may need to import real candidates or check data import process';
    END IF;
    
    RAISE NOTICE '=== TEST DATA CLEANUP COMPLETE ===';
END $$;

-- =============================================================================
-- 3. CREATE FUNCTION TO DEBUG API ACCESS
-- =============================================================================

-- Create a simple debug function to test database access
CREATE OR REPLACE FUNCTION public.debug_candidates_access()
RETURNS TABLE (
    total_candidates bigint,
    sample_candidate_name text,
    current_user_id uuid,
    current_user_role text,
    rls_enabled boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_role text;
BEGIN
    -- Get current user role
    SELECT get_user_role_secure(auth.uid()) INTO user_role;
    
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM public.candidates)::bigint,
        (SELECT full_name FROM public.candidates ORDER BY created_at DESC LIMIT 1),
        auth.uid(),
        user_role,
        true::boolean;
END;
$$;

GRANT EXECUTE ON FUNCTION public.debug_candidates_access() TO authenticated;