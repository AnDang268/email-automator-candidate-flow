-- Check all Wiki posts to debug missing post issue

SELECT 
  id,
  title,
  slug,
  category,
  is_public,
  is_featured,
  is_important,
  published_at,
  expiry_date,
  created_at,
  CASE 
    WHEN is_public = false THEN '❌ NOT PUBLIC'
    WHEN published_at IS NULL THEN '⚠️ NO PUBLISHED DATE'
    WHEN published_at > NOW() THEN '⏰ FUTURE DATE'
    WHEN expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE THEN '🗓️ EXPIRED'
    ELSE '✅ SHOULD BE VISIBLE'
  END as visibility_status
FROM company_wiki_posts
ORDER BY created_at DESC;

-- Check specifically for ISO post
SELECT *
FROM company_wiki_posts
WHERE title ILIKE '%ISO%'
ORDER BY created_at DESC;

-- Count posts by visibility
SELECT 
  CASE 
    WHEN is_public = false THEN 'Draft'
    WHEN published_at IS NULL THEN 'No publish date'
    WHEN published_at > NOW() THEN 'Scheduled (future)'
    WHEN expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE THEN 'Expired'
    ELSE 'Should be visible'
  END as status,
  COUNT(*) as count
FROM company_wiki_posts
GROUP BY status;
