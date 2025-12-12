-- Script to clean up broken image/file URLs in wiki posts
-- Run this to remove URLs pointing to deleted Storage files

-- Option 1: Set NULL for all URLs (if you want to clear everything)
UPDATE company_wiki_posts
SET cover_image_url = NULL
WHERE cover_image_url IS NOT NULL;

UPDATE company_wiki_posts
SET pdf_url = NULL
WHERE pdf_url IS NOT NULL;

-- Option 2: Set NULL only for specific post by ID
-- UPDATE company_wiki_posts
-- SET cover_image_url = NULL, pdf_url = NULL
-- WHERE id = 'YOUR_POST_ID_HERE';

-- Option 3: Clear attachment URLs
UPDATE company_wiki_posts
SET attachment_urls = NULL,
    attachment_paths = NULL
WHERE attachment_urls IS NOT NULL;

-- Verify results
SELECT 
  id,
  title,
  cover_image_url,
  pdf_url,
  attachment_urls
FROM company_wiki_posts
ORDER BY created_at DESC
LIMIT 10;
