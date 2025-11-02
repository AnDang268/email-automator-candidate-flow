-- DEBUG: Check exact error when deleting
-- Run this to test DELETE directly

-- 1. First, get an instance ID to test
SELECT id, instance_name, enabled, created_by
FROM ocr_instance_configs
LIMIT 1;

-- 2. Try to DELETE that ID (replace with actual UUID from step 1)
-- DELETE FROM ocr_instance_configs WHERE id = 'YOUR-UUID-HERE';

-- 3. Check RLS policies again
SELECT 
  policyname, 
  cmd,
  roles,
  CASE 
    WHEN qual IS NOT NULL THEN pg_get_expr(qual, 'ocr_instance_configs'::regclass)
    ELSE 'true'
  END as using_clause,
  CASE 
    WHEN with_check IS NOT NULL THEN pg_get_expr(with_check, 'ocr_instance_configs'::regclass) 
    ELSE 'true'
  END as with_check_clause
FROM pg_policies 
WHERE tablename = 'ocr_instance_configs'
ORDER BY policyname;

-- 4. Check if policies are actually applied
SELECT COUNT(*) as total_instances FROM ocr_instance_configs;

-- 5. Try DELETE with WHERE true (should work if RLS allows)
-- DELETE FROM ocr_instance_configs WHERE id IN (
--   SELECT id FROM ocr_instance_configs LIMIT 1
-- );
