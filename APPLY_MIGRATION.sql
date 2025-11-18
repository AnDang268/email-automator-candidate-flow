/**
 * Script to apply calendar and email fix migration via Supabase Dashboard
 *
 * HƯỚNG DẪN SỬ DỤNG:
 * 1. Mở Supabase Dashboard: https://gfsokdunlgahmjdarwaf.supabase.co
 * 2. Vào SQL Editor
 * 3. Copy toàn bộ nội dung file: supabase/migrations/20251118000000_fix_calendar_and_email_for_interviews.sql
 * 4. Paste vào SQL Editor và click RUN
 * 5. Xem output để verify migration chạy thành công
 */

-- Hoặc chạy script này để check migration đã apply chưa:

-- 1. Check trigger đã tồn tại chưa
SELECT
  trigger_name,
  event_manipulation,
  action_timing,
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_create_calendar_event_for_interview';

-- Expected: 1 row
-- trigger_name: trigger_auto_create_calendar_event_for_interview
-- event_manipulation: INSERT
-- action_timing: AFTER
-- event_object_table: interview_schedules

-- 2. Check RLS policies on calendar_events
SELECT
  policyname,
  permissive,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'calendar_events'
  AND policyname LIKE '%unified%'
ORDER BY policyname;

-- Expected: calendar_events_insert_unified_policy

-- 3. Count existing calendar events vs interview schedules
SELECT
  'calendar_events' as table_name,
  COUNT(*) as count
FROM calendar_events
WHERE event_type = 'interview'
UNION ALL
SELECT
  'interview_schedules',
  COUNT(*)
FROM interview_schedules
WHERE status NOT IN ('cancelled');

-- If migration applied successfully, counts should be close
