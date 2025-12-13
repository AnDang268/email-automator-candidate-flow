-- Check "Test" post details and calendar event status

-- 1. Find the Test post
SELECT 
    id,
    title,
    is_public,
    is_important,
    require_acknowledge,
    created_at,
    updated_at
FROM company_wiki_posts
WHERE title ILIKE '%test%'
ORDER BY created_at DESC;

-- 2. Check if calendar event exists for Test post
SELECT 
    ce.id as event_id,
    ce.title as event_title,
    ce.created_at as event_created_at,
    ce.related_entity_type,
    ce.related_entity_id,
    p.id as wiki_post_id,
    p.title as wiki_title,
    p.is_public,
    p.is_important
FROM company_wiki_posts p
LEFT JOIN calendar_events ce ON ce.related_entity_id = p.id AND ce.related_entity_type = 'wiki_post'
WHERE p.title ILIKE '%test%';

-- 3. Check trigger status
SELECT 
    tgname,
    tgenabled,
    tgrelid::regclass as table_name
FROM pg_trigger
WHERE tgname = 'trigger_wiki_post_create_calendar_event';

-- 4. Check if there are any calendar events with title "test"
SELECT 
    id,
    title,
    related_entity_type,
    related_entity_id,
    created_at
FROM calendar_events
WHERE title ILIKE '%test%'
ORDER BY created_at DESC;
