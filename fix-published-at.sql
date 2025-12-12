-- Fix existing posts: Set published_at for public posts that don't have it
UPDATE company_wiki_posts
SET published_at = COALESCE(published_at, created_at, NOW())
WHERE is_public = true 
  AND published_at IS NULL;

-- Verify the fix
SELECT 
  id,
  title,
  is_public,
  published_at,
  expiry_date,
  CASE 
    WHEN is_public = true
    AND published_at IS NOT NULL
    AND published_at <= NOW()
    AND (expiry_date IS NULL OR expiry_date > CURRENT_DATE)
    THEN '✅ Visible to public'
    ELSE '❌ Hidden'
  END as visibility_status
FROM company_wiki_posts
ORDER BY created_at DESC;
