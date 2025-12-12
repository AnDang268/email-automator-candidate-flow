-- Check specific post by title
SELECT 
  id,
  title,
  is_public,
  is_featured,
  is_important,
  published_at,
  expiry_date,
  created_at,
  CASE 
    WHEN is_public = false THEN '❌ Not public'
    WHEN published_at IS NULL THEN '❌ No published_at'
    WHEN published_at > NOW() THEN '❌ Future date'
    WHEN expiry_date IS NOT NULL AND expiry_date <= CURRENT_DATE THEN '❌ Expired'
    ELSE '✅ Should be visible'
  END as visibility_status,
  -- Check RLS policy conditions
  CASE
    WHEN is_public = true
    AND published_at IS NOT NULL
    AND published_at <= NOW()
    AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)
    THEN '✅ Passes RLS'
    ELSE '❌ Fails RLS'
  END as rls_status
FROM company_wiki_posts
WHERE title ILIKE '%ISO 9001%'
   OR title ILIKE '%CHUẨN BỊ ĐÁNH GIÁ%'
ORDER BY created_at DESC;

-- Also check all posts to see filter
SELECT 
  COUNT(*) as total_posts,
  COUNT(*) FILTER (WHERE is_public = true) as public_posts,
  COUNT(*) FILTER (WHERE published_at IS NOT NULL) as has_published_at,
  COUNT(*) FILTER (WHERE published_at <= NOW()) as not_future,
  COUNT(*) FILTER (WHERE expiry_date IS NULL OR expiry_date > CURRENT_DATE) as not_expired,
  COUNT(*) FILTER (
    WHERE is_public = true
    AND published_at IS NOT NULL
    AND published_at <= NOW()
    AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)
  ) as visible_posts
FROM company_wiki_posts;
