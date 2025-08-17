-- =============================================================================
-- CLEANUP TEST DATA
-- =============================================================================
-- Remove all test data from database as requested
-- =============================================================================

-- =============================================================================
-- 1. Remove test applications first (due to foreign key constraints)
-- =============================================================================
DELETE FROM public.applications 
WHERE candidate_id IN (
    SELECT id FROM public.candidates 
    WHERE email LIKE '%@example.com' 
    OR email = 'test.candidate@example.com'
    OR full_name LIKE '%Test%'
);

-- =============================================================================
-- 2. Remove test candidate profiles
-- =============================================================================
DELETE FROM public.candidate_profiles
WHERE candidate_id IN (
    SELECT id FROM public.candidates 
    WHERE email LIKE '%@example.com' 
    OR email = 'test.candidate@example.com'
    OR full_name LIKE '%Test%'
);

-- =============================================================================
-- 3. Remove test candidates
-- =============================================================================
DELETE FROM public.candidates 
WHERE email LIKE '%@example.com' 
OR email = 'test.candidate@example.com'
OR full_name LIKE '%Test%'
OR full_name IN (
    'Nguyễn Văn An',
    'Trần Thị Bình', 
    'Lê Văn Cường',
    'Phạm Thị Dung',
    'Hoàng Văn Em',
    'Ngô Thị Lan',
    'Đinh Văn Nam',
    'Bùi Thị Hoa',
    'Võ Văn Khang',
    'Đặng Thị Mai',
    'Nguyễn Văn Test'
);

-- =============================================================================
-- 4. Remove test HR actions
-- =============================================================================
DELETE FROM public.hr_actions 
WHERE performed_by = 'SYSTEM' 
AND metadata->>'candidate_id' IN (
    SELECT id::text FROM public.candidates 
    WHERE email LIKE '%@example.com'
);

-- =============================================================================
-- 5. Remove test vote data if any
-- =============================================================================
DO $$
BEGIN
    -- Only delete if tables exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'vote_acts') THEN
        DELETE FROM public.vote_acts WHERE name LIKE '%test%' OR name LIKE '%Test%';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'acts') THEN
        DELETE FROM public.acts WHERE name LIKE '%test%' OR name LIKE '%Test%';
    END IF;
END $$;

-- =============================================================================
-- 6. Verification - show remaining data counts
-- =============================================================================
DO $$
DECLARE
    candidate_count integer;
    application_count integer;
    profile_count integer;
    hr_actions_count integer;
BEGIN
    SELECT COUNT(*) INTO candidate_count FROM public.candidates;
    SELECT COUNT(*) INTO application_count FROM public.applications;
    SELECT COUNT(*) INTO profile_count FROM public.candidate_profiles;
    SELECT COUNT(*) INTO hr_actions_count FROM public.hr_actions;
    
    RAISE NOTICE '=== CLEANUP COMPLETED ===';
    RAISE NOTICE 'Remaining candidates: %', candidate_count;
    RAISE NOTICE 'Remaining applications: %', application_count;
    RAISE NOTICE 'Remaining candidate profiles: %', profile_count;
    RAISE NOTICE 'Remaining hr_actions: %', hr_actions_count;
    
    IF candidate_count = 0 THEN
        RAISE NOTICE '✅ All test data successfully removed';
    ELSE
        RAISE NOTICE '⚠️ Some data remains - may be real user data';
    END IF;
END $$;

-- =============================================================================
-- 7. Log the cleanup action
-- =============================================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_logs') THEN
        INSERT INTO public.security_logs (event_type, user_id, event_data)
        VALUES ('TEST_DATA_CLEANUP_COMPLETED', NULL, 
            jsonb_build_object(
                'action', 'cleanup_test_data',
                'tables_cleaned', ARRAY[
                    'candidates',
                    'applications', 
                    'candidate_profiles',
                    'hr_actions',
                    'vote_acts',
                    'acts'
                ],
                'cleanup_criteria', ARRAY[
                    'email LIKE %@example.com',
                    'full_name LIKE %Test%',
                    'specific test names'
                ],
                'timestamp', NOW(),
                'migration_version', '20250817000002'
            ));
    END IF;
END $$;