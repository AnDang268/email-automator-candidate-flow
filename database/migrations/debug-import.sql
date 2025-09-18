-- Debug script for import issues
-- Run this in Supabase SQL Editor

-- 1. Check if candidate_sources table exists and has data
SELECT 'candidate_sources table' as check_type, COUNT(*) as count
FROM information_schema.tables
WHERE table_name = 'candidate_sources' AND table_schema = 'public';

-- 2. List all available source codes
SELECT 'available_sources' as check_type, code, label, is_active
FROM public.candidate_sources
WHERE is_active = true
ORDER BY sort_order;

-- 3. Check candidates table structure
SELECT 'candidates_columns' as check_type, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'candidates' AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check recent candidates
SELECT 'recent_candidates' as check_type, full_name, email, source, created_at
FROM public.candidates
ORDER BY created_at DESC
LIMIT 5;

-- 5. Check RLS policies on candidates table
SELECT 'candidates_policies' as check_type, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'candidates' AND schemaname = 'public';