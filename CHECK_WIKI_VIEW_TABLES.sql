-- Check if wiki view tracking tables exist
-- Run this in Supabase SQL Editor to diagnose the issue

-- 1. Check all wiki-related tables
SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE '%wiki%'
ORDER BY table_name;

-- 2. Check user_wiki_views table specifically
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
    AND table_name = 'user_wiki_views'
) AS user_wiki_views_exists;

-- 3. If table exists, check its structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'user_wiki_views'
ORDER BY ordinal_position;

-- 4. Check RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename LIKE '%wiki%view%'
ORDER BY tablename, policyname;

-- 5. Check if function exists
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%wiki%view%'
ORDER BY routine_name;
