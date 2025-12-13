-- ========================================
-- VERIFY & FIX CALENDAR AUTO-CREATE TRIGGER
-- Copy-paste vào Supabase SQL Editor
-- ========================================

-- Check 1: Trigger exists?
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table = 'company_wiki_posts'
  AND trigger_name = 'trigger_wiki_post_create_calendar_event';

-- Kết quả mong đợi: 1 row với trigger_name = 'trigger_wiki_post_create_calendar_event'

-- Check 2: Function exists?
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'fn_create_calendar_event_for_wiki_post';

-- Kết quả mong đợi: 1 row với routine_name = 'fn_create_calendar_event_for_wiki_post'

-- Check 3: Test manual trigger (OPTIONAL - chỉ chạy nếu muốn test)
-- Uncomment để test:
/*
DO $$
DECLARE
  v_test_post_id UUID;
BEGIN
  -- Find a wiki post that is important or requires acknowledgment
  SELECT id INTO v_test_post_id
  FROM public.company_wiki_posts
  WHERE is_public = true
    AND (is_important = true OR require_acknowledge = true)
  LIMIT 1;
  
  IF v_test_post_id IS NOT NULL THEN
    RAISE NOTICE 'Testing trigger with post ID: %', v_test_post_id;
    
    -- Manually call the trigger function
    -- This simulates what happens when a post is updated
    UPDATE public.company_wiki_posts
    SET is_public = is_public  -- Dummy update to trigger
    WHERE id = v_test_post_id;
    
    RAISE NOTICE 'Trigger test completed. Check calendar_events table.';
  ELSE
    RAISE NOTICE 'No suitable wiki post found for testing.';
  END IF;
END $$;
*/

-- Check 4: Verify calendar events were created for wiki posts
SELECT 
  ce.id,
  ce.title,
  ce.start_date,
  ce.related_entity_type,
  ce.related_entity_id,
  cwp.title as wiki_post_title,
  cwp.is_important,
  cwp.require_acknowledge
FROM public.calendar_events ce
LEFT JOIN public.company_wiki_posts cwp ON ce.related_entity_id = cwp.id
WHERE ce.related_entity_type = 'wiki_post'
ORDER BY ce.created_at DESC
LIMIT 10;

-- Kết quả: Danh sách calendar events đã tạo cho wiki posts
-- Nếu empty = chưa có wiki post nào trigger auto-create

-- ========================================
-- FIX: Re-apply trigger nếu không tồn tại
-- ========================================
-- Uncomment dòng dưới và run migration file nếu trigger không có:
-- Mở file: supabase/migrations/20251213000003_auto_create_calendar_event_for_wiki.sql
-- Copy-paste toàn bộ vào SQL Editor

-- ========================================
-- MANUAL BACKFILL (OPTIONAL)
-- ========================================
-- Nếu muốn tạo calendar events cho tất cả wiki posts quan trọng hiện có:
/*
DO $$
DECLARE
  v_post RECORD;
  v_event_id UUID;
BEGIN
  FOR v_post IN 
    SELECT * FROM public.company_wiki_posts
    WHERE is_public = true
      AND (is_important = true OR require_acknowledge = true)
      AND id NOT IN (
        SELECT related_entity_id 
        FROM public.calendar_events 
        WHERE related_entity_type = 'wiki_post'
      )
  LOOP
    INSERT INTO public.calendar_events (
      title,
      description,
      event_type,
      start_date,
      end_date,
      all_day,
      location,
      related_entity_type,
      related_entity_id,
      status,
      visibility,
      tags,
      notes
    ) VALUES (
      '📢 ' || v_post.title,
      COALESCE(v_post.summary, 'Tài liệu quan trọng') || E'\n\n🔗 /wiki/' || COALESCE(v_post.slug, v_post.id::text),
      'announcement',
      COALESCE(v_post.published_at::DATE, CURRENT_DATE),
      COALESCE(v_post.published_at::DATE, CURRENT_DATE),
      true,
      'Wiki Portal',
      'wiki_post',
      v_post.id,
      'scheduled',
      'public',
      ARRAY['wiki', v_post.category::text, CASE WHEN v_post.is_important THEN 'important' END]::text[],
      'Backfilled calendar event for wiki post: ' || v_post.title
    )
    RETURNING id INTO v_event_id;
    
    RAISE NOTICE 'Created calendar event % for wiki post: %', v_event_id, v_post.title;
  END LOOP;
END $$;
*/
