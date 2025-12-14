-- Test RPC get_permission_structure() output
SELECT jsonb_pretty(get_permission_structure()) as rpc_output;

-- Count modules returned
SELECT 
  'Total modules' as metric,
  COUNT(*) as count
FROM jsonb_object_keys(get_permission_structure());

-- List all module keys
SELECT 
  'Module keys' as category,
  jsonb_object_keys(get_permission_structure()) as module_key;
