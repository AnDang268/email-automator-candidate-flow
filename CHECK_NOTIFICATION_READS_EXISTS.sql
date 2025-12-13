-- ========================================
-- CHECK IF wiki_notification_reads EXISTS
-- Copy-paste vào Supabase SQL Editor để kiểm tra
-- ========================================

-- Check 1: Table exists?
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'wiki_notification_reads';

-- Kết quả mong đợi:
-- Nếu có table: 1 row với table_name = 'wiki_notification_reads', table_type = 'BASE TABLE'
-- Nếu có view: 1 row với table_name = 'wiki_notification_reads', table_type = 'VIEW'
-- Nếu KHÔNG có: 0 rows

-- Check 2: View exists? (Nếu là view thay vì table)
SELECT 
  schemaname,
  viewname,
  definition
FROM pg_views
WHERE schemaname = 'public'
  AND viewname = 'wiki_notification_reads';

-- Check 3: Columns (nếu table/view tồn tại)
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'wiki_notification_reads'
ORDER BY ordinal_position;

-- Check 4: Count records (nếu có data)
-- Uncomment dòng dưới nếu table đã tồn tại
-- SELECT COUNT(*) as total_reads FROM public.wiki_notification_reads;

-- Check 5: RLS policies (nếu là table)
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'wiki_notification_reads';
