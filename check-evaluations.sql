-- ============================================================================
-- CHECK EVALUATION DATA
-- ============================================================================
-- Copy và chạy trong Supabase SQL Editor để kiểm tra dữ liệu
-- ============================================================================

-- 1. Kiểm tra số lượng evaluations
SELECT
  '1. Total evaluations' as check_name,
  COUNT(*) as count
FROM candidate_evaluations;

-- 2. Xem 5 evaluations gần nhất
SELECT
  '2. Recent evaluations' as info,
  id,
  candidate_id,
  evaluation_stage,
  evaluation_type,
  overall_rating,
  evaluator_name,
  evaluated_at
FROM candidate_evaluations
ORDER BY evaluated_at DESC
LIMIT 5;

-- 3. Kiểm tra candidates có evaluations
SELECT
  '3. Candidates with evaluations' as info,
  c.id,
  c.full_name,
  c.email,
  COUNT(ce.id) as evaluation_count
FROM candidates c
LEFT JOIN candidate_evaluations ce ON c.id = ce.candidate_id
GROUP BY c.id, c.full_name, c.email
HAVING COUNT(ce.id) > 0
ORDER BY evaluation_count DESC
LIMIT 10;

-- 4. Kiểm tra RLS policies
SELECT
  '4. RLS Policies' as info,
  schemaname,
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'candidate_evaluations';

-- 5. Test query giống như trong EvaluationReport
SELECT
  '5. Test report query' as info,
  ce.id,
  ce.candidate_id,
  c.full_name as candidate_name,
  c.email as candidate_email,
  c.status as candidate_status,
  ce.evaluation_stage,
  ce.evaluation_type,
  ce.overall_rating,
  ce.evaluator_name,
  ce.evaluated_at
FROM candidate_evaluations ce
INNER JOIN candidates c ON c.id = ce.candidate_id
ORDER BY ce.evaluated_at DESC
LIMIT 5;
