-- Check current RLS policies for ocr_instance_configs
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'ocr_instance_configs'
ORDER BY policyname;

-- Check if RLS is enabled
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'ocr_instance_configs';

-- Check current user's role
SELECT
  id,
  role,
  email
FROM profiles
WHERE id = auth.uid();

-- Test delete permission
EXPLAIN (VERBOSE, COSTS OFF)
DELETE FROM ocr_instance_configs WHERE id = 'some-uuid';
