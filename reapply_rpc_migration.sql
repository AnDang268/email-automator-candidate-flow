-- Force re-apply latest RPC migration
\echo 'í´„ Dropping old function...'
DROP FUNCTION IF EXISTS get_permission_structure();

\echo 'í³¥ Loading new migration...'
\i supabase/migrations/20251214000000_fix_get_permission_structure_rpc.sql

\echo 'âœ… Migration applied!'
\echo ''
\echo 'í·ª Testing new function...'
SELECT 
  'Module count' as test,
  COUNT(*) as count
FROM jsonb_object_keys(get_permission_structure());

SELECT 
  'Module list' as test,
  jsonb_object_keys(get_permission_structure()) as module_key
LIMIT 10;
