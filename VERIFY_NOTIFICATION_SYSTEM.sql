-- Verify notification system is installed correctly

-- 1. Check if table exists
SELECT EXISTS (
  SELECT FROM pg_tables
  WHERE schemaname = 'public' 
  AND tablename = 'wiki_notification_reads'
) as table_exists;

-- 2. Check if RPC functions exist
SELECT proname, prorettype::regtype
FROM pg_proc
WHERE proname IN ('mark_notification_read', 'get_unread_notification_ids');

-- 3. Check table columns
SELECT column_name, data_type 
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'wiki_notification_reads'
ORDER BY ordinal_position;

-- 4. Check if any reads have been recorded
SELECT COUNT(*) as total_reads FROM public.wiki_notification_reads;

-- 5. Test RPC function (replace 'test_fingerprint' with real fingerprint)
SELECT public.get_unread_notification_ids('test_fingerprint');

-- 6. Check RLS policies
SELECT polname, polcmd, polroles::regrole[]
FROM pg_policy
WHERE polrelid = 'public.wiki_notification_reads'::regclass;
