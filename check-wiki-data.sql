-- Check if there are any public posts
SELECT 
  id,
  title,
  is_public,
  published_at,
  expiry_date,
  created_at,
  CASE 
    WHEN is_public = true THEN '✅ Public'
    ELSE '❌ Not public'
  END as public_status,
  CASE 
    WHEN published_at IS NOT NULL THEN '✅ Published'
    ELSE '❌ Not published'
  END as publish_status,
  CASE 
    WHEN published_at <= NOW() THEN '✅ In past/now'
    ELSE '❌ Future'
  END as time_status,
  CASE 
    WHEN expiry_date IS NULL OR expiry_date > CURRENT_DATE THEN '✅ Not expired'
    ELSE '❌ Expired'
  END as expiry_status
FROM company_wiki_posts
ORDER BY created_at DESC
LIMIT 10;

-- Check RLS policy conditions
SELECT 
  COUNT(*) as total_posts,
  COUNT(*) FILTER (WHERE is_public = true) as public_posts,
  COUNT(*) FILTER (WHERE published_at IS NOT NULL) as published_posts,
  COUNT(*) FILTER (WHERE published_at <= NOW()) as not_future,
  COUNT(*) FILTER (WHERE expiry_date IS NULL OR expiry_date > CURRENT_DATE) as not_expired,
  COUNT(*) FILTER (
    WHERE is_public = true
    AND published_at IS NOT NULL
    AND published_at <= NOW()
    AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)
  ) as passes_rls_policy
FROM company_wiki_posts;
