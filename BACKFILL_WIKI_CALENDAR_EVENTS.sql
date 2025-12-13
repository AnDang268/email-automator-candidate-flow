-- ========================================
-- BACKFILL CALENDAR EVENTS FOR EXISTING WIKI POSTS
-- ========================================
-- Tạo calendar events cho TẤT CẢ wiki posts quan trọng đã tồn tại

-- Insert calendar events for all existing important/acknowledge-required wiki posts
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
  created_by,
  organizer_name,
  notes
)
SELECT 
  '📢 ' || p.title AS title,
  CASE 
    WHEN p.is_important THEN '⚠️ QUAN TRỌNG: '
    ELSE ''
  END || 
  COALESCE(p.summary, 'Tài liệu quan trọng trong Wiki công ty') ||
  E'\n\n🔗 Xem chi tiết: /wiki/' || COALESCE(p.slug, p.id::text) ||
  CASE 
    WHEN p.require_acknowledge THEN E'\n\n✅ Yêu cầu xác nhận đã đọc'
    ELSE ''
  END AS description,
  CASE p.category
    WHEN 'announcement' THEN 'announcement'
    WHEN 'policy' THEN 'company_event'
    WHEN 'regulation' THEN 'company_event'
    ELSE 'meeting'
  END AS event_type,
  COALESCE(p.published_at::DATE, CURRENT_DATE) AS start_date,
  COALESCE(p.published_at::DATE, CURRENT_DATE) AS end_date,
  true AS all_day,
  'Wiki Portal' AS location,
  'wiki_post' AS related_entity_type,
  p.id AS related_entity_id,
  'scheduled' AS status,
  'public' AS visibility,
  ARRAY['wiki', p.category::text, CASE WHEN p.is_important THEN 'important' END]::text[] AS tags,
  p.created_by,
  'Wiki System' AS organizer_name,
  'Auto-created from Wiki post: ' || p.title AS notes
FROM public.company_wiki_posts p
WHERE p.is_public = true
  AND (p.is_important = true OR p.require_acknowledge = true)
  -- Chỉ tạo nếu chưa có event cho post này
  AND NOT EXISTS (
    SELECT 1 
    FROM public.calendar_events ce 
    WHERE ce.related_entity_type = 'wiki_post' 
      AND ce.related_entity_id = p.id
  );

-- Xem kết quả
SELECT 
  COUNT(*) AS total_events_created,
  STRING_AGG(title, ', ' ORDER BY created_at DESC) AS event_titles
FROM public.calendar_events
WHERE related_entity_type = 'wiki_post';

-- ✅ Backfill completed!
-- Verify chi tiết:
-- SELECT * FROM calendar_events WHERE related_entity_type = 'wiki_post' ORDER BY created_at DESC;
