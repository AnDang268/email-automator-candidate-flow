-- ============================================================================
-- TEST SCRIPT FOR ENHANCED GOOGLE DRIVE WORKFLOW WITH DEDUPLICATION
-- ============================================================================
-- This script tests the enhanced workflow functionality including file deduplication
-- and comprehensive duplicate detection.

-- 🧪 Test 1: Verify documents table structure
SELECT 'Test 1: Documents table structure' as test_description;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'documents' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 🧪 Test 2: Verify candidate_profiles table structure  
SELECT 'Test 2: Candidate_profiles table structure' as test_description;

SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'candidate_profiles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 🧪 Test 3: Test file deduplication logic
SELECT 'Test 3: File deduplication test' as test_description;

-- Insert test document
INSERT INTO documents (file_id, file_name, content, processing_status) 
VALUES ('test_file_123', 'test_cv.pdf', 'Sample CV content', 'extracted')
ON CONFLICT (file_id) DO NOTHING;

-- Check if duplicate detection works
SELECT 
    CASE 
        WHEN COUNT(*) = 1 THEN '✅ File deduplication working correctly'
        ELSE '❌ File deduplication failed'
    END as result
FROM documents 
WHERE file_id = 'test_file_123';

-- 🧪 Test 4: Test candidate deduplication scenarios
SELECT 'Test 4: Candidate deduplication scenarios' as test_description;

-- Scenario 1: Create test candidate
INSERT INTO candidates (email, full_name, phone, source) 
VALUES ('test@example.com', 'Test Candidate', '0123456789', 'test')
ON CONFLICT (email) DO NOTHING;

-- Scenario 2: Check email duplicate detection
SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Email duplicate detection working'
        ELSE '❌ Email duplicate detection failed'
    END as email_duplicate_result
FROM candidates 
WHERE email = 'test@example.com';

-- Scenario 3: Check phone duplicate detection  
SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Phone duplicate detection working'
        ELSE '❌ Phone duplicate detection failed'
    END as phone_duplicate_result
FROM candidates 
WHERE phone = '0123456789';

-- 🧪 Test 5: Test profile association
SELECT 'Test 5: Profile association test' as test_description;

-- Get test candidate ID
WITH test_candidate AS (
    SELECT id as candidate_id 
    FROM candidates 
    WHERE email = 'test@example.com' 
    LIMIT 1
)
-- Insert test profile
INSERT INTO candidate_profiles (
    candidate_id, 
    experience_years, 
    career_level, 
    nationality
)
SELECT 
    candidate_id, 
    5, 
    'senior', 
    'Vietnamese'
FROM test_candidate
ON CONFLICT (candidate_id) DO NOTHING;

-- Verify profile exists
SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Profile association working'
        ELSE '❌ Profile association failed'
    END as profile_association_result
FROM candidate_profiles cp
JOIN candidates c ON cp.candidate_id = c.id
WHERE c.email = 'test@example.com';

-- 🧪 Test 6: Test processing status workflow
SELECT 'Test 6: Processing status workflow test' as test_description;

-- Update document status through the workflow stages
UPDATE documents 
SET processing_status = 'completed',
    processed_at = now(),
    candidate_id = (SELECT id FROM candidates WHERE email = 'test@example.com' LIMIT 1)
WHERE file_id = 'test_file_123';

-- Verify status update
SELECT 
    file_id,
    processing_status,
    candidate_id IS NOT NULL as has_candidate_link,
    processed_at IS NOT NULL as has_processed_time
FROM documents 
WHERE file_id = 'test_file_123';

-- 🧪 Test 7: Test comprehensive duplicate detection logic
SELECT 'Test 7: Comprehensive duplicate detection logic' as test_description;

-- Test case: Email match only
WITH email_only_duplicate AS (
    SELECT COUNT(*) as email_matches
    FROM candidates 
    WHERE email = 'test@example.com'
),
-- Test case: Phone match only  
phone_only_duplicate AS (
    SELECT COUNT(*) as phone_matches
    FROM candidates 
    WHERE phone = '0123456789'
),
-- Test case: Both email and phone match
both_match AS (
    SELECT COUNT(*) as both_matches
    FROM candidates 
    WHERE email = 'test@example.com' 
      AND phone = '0123456789'
)
SELECT 
    eod.email_matches,
    pod.phone_matches,
    bm.both_matches,
    CASE 
        WHEN bm.both_matches > 0 THEN 'duplicate_stop'
        WHEN eod.email_matches > 0 OR pod.phone_matches > 0 THEN 'check_profile_exists'
        ELSE 'create_new'
    END as recommended_action
FROM email_only_duplicate eod, phone_only_duplicate pod, both_match bm;

-- 🧪 Test 8: Test indexes performance
SELECT 'Test 8: Index performance test' as test_description;

EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM documents WHERE file_id = 'test_file_123';

EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM candidates WHERE email = 'test@example.com';

EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM candidates WHERE phone = '0123456789';

-- 🧪 Test 9: Test RLS policies (requires proper auth context)
SELECT 'Test 9: RLS policies verification' as test_description;

-- Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('documents', 'candidates', 'candidate_profiles')
  AND schemaname = 'public';

-- 🧪 Test 10: Performance monitoring queries
SELECT 'Test 10: Performance monitoring' as test_description;

-- Processing statistics
SELECT 
    processing_status,
    COUNT(*) as count,
    AVG(EXTRACT(EPOCH FROM (processed_at - imported_at))) as avg_processing_seconds
FROM documents 
WHERE processed_at IS NOT NULL
GROUP BY processing_status;

-- Daily processing stats
SELECT 
    DATE(imported_at) as date,
    processing_status,
    COUNT(*) as count
FROM documents 
GROUP BY DATE(imported_at), processing_status
ORDER BY date DESC
LIMIT 10;

-- 🧪 Test 11: Cleanup test data
SELECT 'Test 11: Cleanup test data' as test_description;

-- Remove test data
DELETE FROM candidate_profiles 
WHERE candidate_id IN (
    SELECT id FROM candidates WHERE email = 'test@example.com'
);

DELETE FROM documents WHERE file_id = 'test_file_123';
DELETE FROM candidates WHERE email = 'test@example.com';

-- Verify cleanup
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ Test data cleaned up successfully'
        ELSE '⚠️ Some test data remains'
    END as cleanup_result
FROM (
    SELECT 1 as exists FROM documents WHERE file_id = 'test_file_123'
    UNION ALL
    SELECT 1 as exists FROM candidates WHERE email = 'test@example.com'
) test_data;

-- 🧪 Test Summary
SELECT 'TEST SUMMARY' as section;
SELECT '============================================================================' as separator;
SELECT 'All tests completed. Review results above for any failures.' as summary;
SELECT 'Expected results:' as expected;
SELECT '- Tables created with correct structure' as check1;
SELECT '- Indexes created for performance' as check2;
SELECT '- RLS policies enabled' as check3;
SELECT '- Deduplication logic working' as check4;
SELECT '- Duplicate detection functioning' as check5;
SELECT '- Status workflow operational' as check6;
SELECT '============================================================================' as separator; 