-- Database diagnostic queries
-- Run these in Supabase SQL Editor one by one

-- 1. Check if profiles table is accessible
SELECT count(*) as profile_count FROM profiles;

-- 2. Check sample profiles data
SELECT id, email, role, role_code, is_active 
FROM profiles 
LIMIT 3;

-- 3. Check if RPC functions exist
SELECT 
    routine_name, 
    routine_type,
    security_type,
    routine_definition
FROM information_schema.routines 
WHERE routine_name IN ('update_user_role_safe', 'toggle_user_status_safe')
ORDER BY routine_name;

-- 4. Check if hr_action_types table exists
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_name = 'hr_action_types'
) as hr_action_types_exists;

-- 5. If hr_action_types exists, show its content
SELECT action_type, description 
FROM hr_action_types 
ORDER BY action_type;

-- 6. Check if there are any triggers on profiles table
SELECT 
    trigger_name, 
    event_manipulation, 
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'profiles'
ORDER BY trigger_name;

-- 7. Test direct profile update (use actual user ID)
-- UPDATE profiles SET role = 'user', role_code = 'user' WHERE id = 'your-user-id-here';

-- 8. Check for any constraints on profiles table
SELECT 
    constraint_name, 
    constraint_type, 
    table_name,
    column_name
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'profiles'
ORDER BY constraint_type, constraint_name;