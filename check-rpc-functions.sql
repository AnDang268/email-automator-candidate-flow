-- Check if RPC functions exist
SELECT 
    routine_name, 
    routine_type,
    security_type
FROM information_schema.routines 
WHERE routine_name IN ('update_user_role_safe', 'toggle_user_status_safe');

-- Test the functions exist
SELECT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'update_user_role_safe'
) as update_function_exists;

SELECT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'toggle_user_status_safe'
) as toggle_function_exists;