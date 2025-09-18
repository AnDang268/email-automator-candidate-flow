-- Check constraints and relationships that might cause 409 conflicts
-- Run this in Supabase SQL Editor

-- 1. Check all constraints on candidates table
SELECT 'candidates_constraints' as check_type,
       constraint_name,
       constraint_type,
       column_name
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'candidates'
  AND tc.table_schema = 'public'
ORDER BY constraint_type, constraint_name;

-- 2. Check foreign key references FROM candidates table
SELECT 'candidates_fk_references' as check_type,
       tc.constraint_name,
       kcu.column_name,
       ccu.table_name AS foreign_table_name,
       ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'candidates'
  AND tc.table_schema = 'public';

-- 3. Check if candidate_sources table exists and has the expected source codes
SELECT 'source_codes_available' as check_type,
       code, label, is_active
FROM public.candidate_sources
WHERE is_active = true
ORDER BY sort_order;

-- 4. Check unique constraints specifically
SELECT 'unique_constraints' as check_type,
       constraint_name,
       column_name
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'candidates'
  AND tc.table_schema = 'public'
  AND tc.constraint_type = 'UNIQUE';