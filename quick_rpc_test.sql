-- Quick test: What does RPC actually return?
SELECT 
  jsonb_pretty(get_permission_structure()) as rpc_output
LIMIT 1;
