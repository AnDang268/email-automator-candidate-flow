-- Verify migration was successful
-- Run this in Supabase SQL Editor to check foreign keys

-- 1. Check all foreign keys on user_resources
SELECT
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS references_table,
    ccu.column_name AS references_column
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'user_resources'
ORDER BY kcu.column_name;

-- 2. Check if we can JOIN to profiles
-- This should work if foreign keys exist
SELECT
    ur.id,
    ur.user_id,
    p.full_name,
    p.email
FROM user_resources ur
LEFT JOIN profiles p ON ur.user_id = p.id
LIMIT 5;
