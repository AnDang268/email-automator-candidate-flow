-- Fix missing slugs for wiki posts
-- Generate slug from title (lowercase, replace spaces with hyphens, remove special chars)

UPDATE company_wiki_posts
SET slug = LOWER(
  REGEXP_REPLACE(
    REGEXP_REPLACE(
      TRANSLATE(
        title,
        'áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴĐ',
        'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydaaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'
      ),
      '[^a-z0-9\s-]', '', 'g'
    ),
    '\s+', '-', 'g'
  )
)
WHERE slug IS NULL OR slug = '';

-- Add unique suffix if duplicate slugs exist
WITH duplicates AS (
  SELECT slug, ROW_NUMBER() OVER (PARTITION BY slug ORDER BY created_at) as rn
  FROM company_wiki_posts
  WHERE slug IS NOT NULL
)
UPDATE company_wiki_posts p
SET slug = p.slug || '-' || d.rn
FROM duplicates d
WHERE p.slug = d.slug AND d.rn > 1;

-- Verify results
SELECT 
  id,
  title,
  slug,
  CASE 
    WHEN slug IS NULL OR slug = '' THEN '❌ Missing slug'
    ELSE '✅ Has slug'
  END as status
FROM company_wiki_posts
ORDER BY created_at DESC
LIMIT 20;
