-- Check hr_actions table structure and foreign key constraints
-- Run this in Supabase SQL Editor to diagnose the issue

-- 1. Check hr_actions table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'hr_actions' AND table_schema = 'public';

-- 2. Check foreign key constraints
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name='hr_actions'
    AND tc.table_schema = 'public';

-- 3. Check hr_action_types table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'hr_action_types' AND table_schema = 'public';

-- 4. Check what values are actually being inserted
SELECT action_type, COUNT(*) as count
FROM hr_actions
GROUP BY action_type
ORDER BY count DESC;

-- 5. Check if action_type field references 'code' or 'id'
-- This will help identify the mismatch
SELECT DISTINCT ha.action_type, hat.code, hat.label, hat.id
FROM hr_actions ha
LEFT JOIN hr_action_types hat ON ha.action_type = hat.code
WHERE hat.code IS NULL;