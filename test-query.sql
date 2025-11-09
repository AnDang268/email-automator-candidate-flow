-- Test 1: Check evaluations exist
SELECT 'Test 1: Total evaluations' as test, COUNT(*) as count FROM candidate_evaluations;

-- Test 2: Check candidates table columns
SELECT 'Test 2: Candidates columns' as test;
SELECT column_name FROM information_schema.columns WHERE table_name = 'candidates' ORDER BY ordinal_position;

-- Test 3: Check if application_status column exists
SELECT 'Test 3: Has application_status?' as test,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'candidates' AND column_name = 'application_status'
  ) THEN 'YES' ELSE 'NO' END as result;

-- Test 4: Try to fetch candidates with different column combinations
SELECT 'Test 4: Fetch candidates' as test;
SELECT id, full_name, email, phone FROM candidates LIMIT 5;

-- Test 5: Manual join (exactly what the app does)
SELECT 'Test 5: Manual join test' as test;
SELECT
  ce.id,
  ce.candidate_id,
  c.full_name as candidate_name,
  c.email as candidate_email,
  ce.evaluation_stage,
  ce.evaluation_type,
  ce.overall_rating,
  ce.evaluated_at
FROM candidate_evaluations ce
LEFT JOIN candidates c ON c.id = ce.candidate_id
ORDER BY ce.evaluated_at DESC;
