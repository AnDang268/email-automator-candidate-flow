-- ========================================
-- DEBUG WIKI CALENDAR TRIGGER
-- ========================================
-- Kiểm tra trigger có fire không

-- 1. Check trigger exists
SELECT 
  tgname AS trigger_name,
  tgenabled AS enabled,
  proname AS function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname = 'trigger_wiki_post_create_calendar_event';

-- 2. Check recent wiki posts
SELECT 
  id,
  title,
  is_public,
  is_important,
  require_acknowledge,
  published_at,
  created_at
FROM company_wiki_posts
ORDER BY created_at DESC
LIMIT 5;

-- 3. Check if calendar events created for those posts
SELECT 
  ce.id AS event_id,
  ce.title AS event_title,
  ce.related_entity_id AS wiki_post_id,
  ce.created_at AS event_created_at,
  p.title AS wiki_title,
  p.is_public,
  p.is_important,
  p.require_acknowledge
FROM calendar_events ce
LEFT JOIN company_wiki_posts p ON ce.related_entity_id = p.id
WHERE ce.related_entity_type = 'wiki_post'
ORDER BY ce.created_at DESC
LIMIT 10;

-- 4. Find wiki posts that SHOULD have events but DON'T
SELECT 
  p.id,
  p.title,
  p.is_public,
  p.is_important,
  p.require_acknowledge,
  p.published_at,
  'MISSING CALENDAR EVENT!' AS status
FROM company_wiki_posts p
WHERE p.is_public = true
  AND (p.is_important = true OR p.require_acknowledge = true)
  AND NOT EXISTS (
    SELECT 1 
    FROM calendar_events ce 
    WHERE ce.related_entity_type = 'wiki_post' 
      AND ce.related_entity_id = p.id
  )
ORDER BY p.created_at DESC;

-- ✅ Instructions:
-- 1. Run script này
-- 2. Check trigger enabled = 't' (true)
-- 3. Check recent posts có is_public + is_important
-- 4. Check calendar events đã tạo chưa
-- 5. Nếu có posts missing event → Trigger không fire hoặc có lỗi
